import { describe, expect, it, vi } from "vitest"
import type { ResumeVersionView } from "@/modules/resume/@types"
import { RESUME_LIMITS, RESUME_TASK_IDS } from "@/modules/resume/constants/resume"
import {
  OTHER_SUBJECT,
  OTHER_USER_ID,
  PROFILE,
  SUBJECT,
  UPDATED_PROFILE,
  USER_ID,
  setupResume,
} from "@/modules/resume/server/__tests__/fixtures"

const REQUEST = { templateKey: "classic", language: "en", assistance: "none" } as const

async function generateReady(context: ReturnType<typeof setupResume>, request: object = REQUEST) {
  const started = await context.service.requestGeneration(SUBJECT, request)
  if (!started.ok || started.value.kind !== "started") throw new Error("generation did not start")
  await context.service.runGeneration(started.value.generation.id)
  const overview = await context.service.getOverview(USER_ID)
  if (!overview.ok || overview.value.latest === null) throw new Error("no version")
  return { generationId: started.value.generation.id, version: overview.value.latest }
}

function editFrom(version: ResumeVersionView) {
  const content = version.content
  return {
    baseVersionId: version.id,
    baseContentHash: version.contentHash,
    headline: content.headline?.text ?? null,
    summary: content.summary?.text ?? null,
    experiences: content.experiences.map((item) => ({
      ref: item.ref,
      description: item.description?.text ?? null,
      bullets: item.bullets.map((bullet) => bullet.text),
    })),
    projects: content.projects.map((item) => ({ ref: item.ref, description: item.description?.text ?? null })),
    education: content.education.map((item) => item.ref),
    certifications: content.certifications.map((item) => item.ref),
    skills: content.skills.map((item) => item.ref),
    languages: content.languages.map((item) => item.ref),
    links: content.links.map((item) => item.ref),
  }
}

describe("requestGeneration", () => {
  it("queues a durable task with only an opaque identifier", async () => {
    const context = setupResume()
    const result = await context.service.requestGeneration(SUBJECT, REQUEST)

    expect(result.ok && result.value.kind).toBe("started")
    expect(context.dispatcher.dispatched).toHaveLength(1)
    const [dispatch] = context.dispatcher.dispatched
    expect(dispatch.taskId).toBe(RESUME_TASK_IDS.generate)
    expect(Object.keys(dispatch.payload)).toEqual(["generationId"])
    expect(JSON.stringify(dispatch.payload)).not.toMatch(/Ada|Kafka|Backend/)
    expect(context.store.generations[0]).toMatchObject({ status: "queued", runId: dispatch.runId })
  })

  it("requires a confirmed profile and valid input", async () => {
    const context = setupResume()
    context.setProfile(null)
    expect(await context.service.requestGeneration(SUBJECT, REQUEST)).toEqual({
      ok: false,
      error: "profile_not_confirmed",
    })
    expect(await context.service.requestGeneration(SUBJECT, { ...REQUEST, language: "de" })).toMatchObject({
      ok: false,
      error: "invalid_input",
    })
    expect(context.dispatcher.dispatched).toHaveLength(0)
  })

  it("refuses AI assistance when it is not configured", async () => {
    const context = setupResume({ wording: null })
    expect(await context.service.requestGeneration(SUBJECT, { ...REQUEST, assistance: "ai" })).toEqual({
      ok: false,
      error: "assist_not_configured",
    })
  })

  it("returns the running generation for an identical request and refuses a different one", async () => {
    const context = setupResume()
    await context.service.requestGeneration(SUBJECT, REQUEST)
    const again = await context.service.requestGeneration(SUBJECT, REQUEST)
    expect(again.ok && again.value.kind).toBe("in_progress")
    expect(await context.service.requestGeneration(SUBJECT, { ...REQUEST, language: "fr" })).toEqual({
      ok: false,
      error: "generation_in_progress",
    })
    expect(context.dispatcher.dispatched).toHaveLength(1)
  })

  it("replaces a generation that stopped reporting progress", async () => {
    const context = setupResume()
    await context.service.requestGeneration(SUBJECT, REQUEST)
    context.advance(RESUME_LIMITS.staleAfterMs + 1)
    const retried = await context.service.requestGeneration(SUBJECT, { ...REQUEST, language: "fr" })
    expect(retried.ok && retried.value.kind).toBe("started")
    expect(context.store.generations[0]).toMatchObject({ status: "failed", failure: "interrupted" })
  })

  it("fails closed when the durable dispatcher is unavailable", async () => {
    const context = setupResume()
    context.dispatcher.failNextWith("unconfigured")
    expect(await context.service.requestGeneration(SUBJECT, REQUEST)).toEqual({
      ok: false,
      error: "generation_unavailable",
    })
    expect(context.store.generations[0]).toMatchObject({ status: "failed", failure: "dispatch_failed" })
  })

  it("reuses a version generated from the same fingerprint without new work", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const dispatchesBefore = context.dispatcher.dispatched.length

    const reused = await context.service.requestGeneration(SUBJECT, REQUEST)

    expect(reused.ok && reused.value.kind).toBe("reused")
    expect(reused.ok && reused.value.kind === "reused" && reused.value.version.id).toBe(version.id)
    expect(context.dispatcher.dispatched).toHaveLength(dispatchesBefore)
    expect(context.store.versions).toHaveLength(1)
    expect(context.events).toContainEqual({ type: "resume.generation.reused", resumeVersionId: version.id })
  })

  it("limits AI-assisted generations per hour", async () => {
    const wording = vi.fn(async () => ({ headline: null, summary: null, experiences: [], projects: [] }))
    const context = setupResume({ wording })
    for (let index = 0; index < RESUME_LIMITS.generationsPerHour; index += 1) {
      const started = await context.service.requestGeneration(SUBJECT, {
        ...REQUEST,
        assistance: "ai",
        templateKey: index % 2 === 0 ? "classic" : "modern",
      })
      if (started.ok && started.value.kind === "started") {
        await context.service.failGeneration(started.value.generation.id, "interrupted")
      }
    }
    expect(await context.service.requestGeneration(SUBJECT, { ...REQUEST, assistance: "ai", templateKey: "compact" })).toEqual({
      ok: false,
      error: "rate_limited",
    })
  })
})

describe("runGeneration", () => {
  it("composes, verifies, renders, and stores a private PDF", async () => {
    const context = setupResume()
    const stages: string[] = []
    const started = await context.service.requestGeneration(SUBJECT, REQUEST)
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")

    await context.service.runGeneration(started.value.generation.id, (stage) => stages.push(stage))

    expect(stages).toEqual(["composing", "verifying", "rendering", "storing", "ready"])
    expect(context.store.generations[0]).toMatchObject({ status: "ready", stage: "ready" })
    expect(context.store.versions[0]).toMatchObject({
      version: 1,
      origin: "generated",
      assistance: "none",
      profileVersionId: PROFILE.id,
      templateKey: "classic",
      language: "en",
    })
    expect(context.store.renders[0]).toMatchObject({ status: "ready", pageCount: 1 })
    expect(context.storage.uploads.size).toBe(1)
    const [bytes] = [...context.storage.uploads.values()]
    expect(Buffer.from(bytes.subarray(0, 5)).toString("latin1")).toBe("%PDF-")
  })

  it("is idempotent when the task is delivered twice", async () => {
    const context = setupResume()
    const { generationId } = await generateReady(context)
    await context.service.runGeneration(generationId)
    expect(context.store.versions).toHaveLength(1)
    expect(context.storage.uploads.size).toBe(1)
  })

  it("applies supported AI wording and rejects unsupported claims", async () => {
    const wording = vi.fn(async () => ({
      headline: "Backend engineer",
      summary: "Award-winning backend engineer.",
      experiences: [
        {
          ref: "experience:exp-1",
          description: "Built the services behind the order pipeline.",
          bullets: ["Migrated the order pipeline to Kafka.", "Cut processing time by 40%."],
        },
      ],
      projects: [],
    }))
    const context = setupResume({ wording })
    const { version } = await generateReady(context, { ...REQUEST, assistance: "ai", language: "fr" })

    expect(wording).toHaveBeenCalledTimes(1)
    expect(wording.mock.calls[0]).toEqual([expect.objectContaining({ language: "fr" })])
    expect(JSON.stringify(wording.mock.calls[0])).not.toMatch(/Ada Lovelace/)
    expect(version.content.summary?.origin).toBe("fact")
    expect(version.content.experiences[0].description?.origin).toBe("assisted")
    expect(version.rejectedProposals).toBe(1)
    expect(context.events).toContainEqual({ type: "resume.proposal.rejected", ref: "summary", reason: "inflated_claim" })
  })

  it("rechecks AI consent before inference and fails without it", async () => {
    const wording = vi.fn()
    const context = setupResume({ wording })
    const started = await context.service.requestGeneration(SUBJECT, { ...REQUEST, assistance: "ai" })
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")
    context.setInferenceAllowed(false)

    await context.service.runGeneration(started.value.generation.id)

    expect(wording).not.toHaveBeenCalled()
    expect(context.store.generations[0]).toMatchObject({ status: "failed", failure: "consent_required" })
    expect(context.store.versions).toHaveLength(0)
  })

  it("lets model failures propagate for a durable retry", async () => {
    const context = setupResume({ wording: async () => Promise.reject(new Error("timeout")) })
    const started = await context.service.requestGeneration(SUBJECT, { ...REQUEST, assistance: "ai" })
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")
    await expect(context.service.runGeneration(started.value.generation.id)).rejects.toThrow("timeout")
    await context.service.failGeneration(started.value.generation.id, "interrupted")
    expect(context.store.generations[0]).toMatchObject({ status: "failed", failure: "interrupted" })
  })

  it("refuses to generate from a profile that changed after the request", async () => {
    const context = setupResume()
    const started = await context.service.requestGeneration(SUBJECT, REQUEST)
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")
    context.setProfile(UPDATED_PROFILE)

    await context.service.runGeneration(started.value.generation.id)

    expect(context.store.generations[0]).toMatchObject({ status: "failed", failure: "profile_changed" })
  })

  it("records an unconfigured private storage as a render failure", async () => {
    const context = setupResume({ storageConfigured: false })
    const started = await context.service.requestGeneration(SUBJECT, REQUEST)
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")

    await context.service.runGeneration(started.value.generation.id)

    expect(context.store.renders[0]).toMatchObject({ status: "failed", failure: "storage_unconfigured" })
    expect(context.store.generations[0]).toMatchObject({ status: "failed", failure: "render_failed" })
  })
})

describe("editVersion", () => {
  it("records a new immutable version linked to its parent and renders it", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const edit = editFrom(version)

    const result = await context.service.editVersion(SUBJECT, {
      ...edit,
      templateKey: "modern",
      experiences: [edit.experiences[1], edit.experiences[0]],
      links: [],
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toMatchObject({ version: 2, origin: "edited", template: { key: "modern", version: 1 } })
    expect(context.store.versions[1].parentVersionId).toBe(version.id)
    expect(context.store.versions[0].contentHash).toBe(version.contentHash)
    expect(context.dispatcher.dispatched.at(-1)).toMatchObject({ taskId: RESUME_TASK_IDS.render })

    const renderId = context.dispatcher.dispatched.at(-1)?.payload.renderId as string
    await context.service.runRender(renderId)
    expect(context.store.renders.find((render) => render.id === renderId)).toMatchObject({ status: "ready" })
  })

  it("rejects edits that add unsupported claims", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const edit = editFrom(version)
    const result = await context.service.editVersion(SUBJECT, {
      ...edit,
      experiences: [{ ...edit.experiences[0], bullets: ["Led a team of 12 engineers."] }, edit.experiences[1]],
    })
    expect(result).toEqual({
      ok: false,
      error: "unsupported_claims",
      issues: { "experiences.0.bullets.0": "unsupported_number" },
    })
    expect(context.store.versions).toHaveLength(1)
  })

  it("returns the base version for an edit that changes nothing", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const result = await context.service.editVersion(SUBJECT, editFrom(version))
    expect(result.ok && result.value.id).toBe(version.id)
    expect(context.store.versions).toHaveLength(1)
  })

  it("edits an earlier version of the current profile as the next version", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const second = await context.service.editVersion(SUBJECT, { ...editFrom(version), links: [] })
    if (!second.ok) throw new Error("edit failed")

    const result = await context.service.editVersion(SUBJECT, { ...editFrom(version), skills: [] })

    expect(result).toMatchObject({ ok: true, value: { version: 3, origin: "edited" } })
    expect(context.store.versions.at(-1)).toMatchObject({ version: 3, parentVersionId: version.id })
  })

  it("rejects stale bases and edits after a profile change", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const edit = editFrom(version)
    expect(await context.service.editVersion(SUBJECT, { ...edit, baseContentHash: "f".repeat(64) })).toEqual({
      ok: false,
      error: "version_conflict",
    })
    context.setProfile(UPDATED_PROFILE)
    expect(await context.service.editVersion(SUBJECT, { ...edit, summary: null })).toEqual({
      ok: false,
      error: "profile_changed",
    })
  })
})

describe("approve", () => {
  async function approvable() {
    const context = setupResume()
    const { version } = await generateReady(context)
    const render = context.store.renders[0]
    return { context, version, fileHash: render.fileHash as string }
  }

  it("approves the exact rendered version and completes the gate", async () => {
    const { context, version, fileHash } = await approvable()
    expect((await context.service.getGate(USER_ID)).ok && (await context.service.getGate(USER_ID))).toMatchObject({
      value: { state: "not_approved" },
    })

    const result = await context.service.approve(SUBJECT, {
      resumeVersionId: version.id,
      contentHash: version.contentHash,
      fileHash,
    })

    expect(result).toMatchObject({
      ok: true,
      value: { state: "approved", approval: { resumeVersionId: version.id, contentHash: version.contentHash, fileHash } },
    })
    expect(context.store.approvals[0]).toMatchObject({ profileVersionId: PROFILE.id, sessionId: SUBJECT.sessionId })
  })

  it("requires the content and file hashes the user reviewed", async () => {
    const { context, version, fileHash } = await approvable()
    expect(
      await context.service.approve(SUBJECT, { resumeVersionId: version.id, contentHash: "0".repeat(64), fileHash }),
    ).toEqual({ ok: false, error: "hash_mismatch" })
    expect(
      await context.service.approve(SUBJECT, {
        resumeVersionId: version.id,
        contentHash: version.contentHash,
        fileHash: "0".repeat(64),
      }),
    ).toEqual({ ok: false, error: "hash_mismatch" })
    expect(context.store.approvals).toHaveLength(0)
  })

  it("refuses approval before the PDF is ready", async () => {
    const context = setupResume({ storageConfigured: false })
    const started = await context.service.requestGeneration(SUBJECT, REQUEST)
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")
    await context.service.runGeneration(started.value.generation.id)
    const version = context.store.versions[0]
    expect(
      await context.service.approve(SUBJECT, {
        resumeVersionId: version.id,
        contentHash: version.contentHash,
        fileHash: "0".repeat(64),
      }),
    ).toEqual({ ok: false, error: "render_not_ready" })
  })

  it("invalidates the gate when the profile changes and blocks approving the old version", async () => {
    const { context, version, fileHash } = await approvable()
    await context.service.approve(SUBJECT, { resumeVersionId: version.id, contentHash: version.contentHash, fileHash })
    context.setProfile(UPDATED_PROFILE)

    expect(await context.service.getGate(USER_ID)).toMatchObject({ ok: true, value: { state: "invalidated" } })
    expect(
      await context.service.approve(SUBJECT, { resumeVersionId: version.id, contentHash: version.contentHash, fileHash }),
    ).toEqual({ ok: false, error: "profile_changed" })
  })

  it("rejects a stored version whose content no longer verifies", async () => {
    const { context, version, fileHash } = await approvable()
    const stored = context.store.versions[0]
    stored.content = { ...stored.content, headline: { text: "Chief Executive Officer", ref: "headline", origin: "fact" } }
    expect(
      await context.service.approve(SUBJECT, { resumeVersionId: version.id, contentHash: version.contentHash, fileHash }),
    ).toEqual({ ok: false, error: "hash_mismatch" })
  })

  it("approves an existing earlier version of the current profile", async () => {
    const { context, version, fileHash } = await approvable()
    await context.service.editVersion(SUBJECT, { ...editFrom(version), links: [] })
    const result = await context.service.approve(SUBJECT, {
      resumeVersionId: version.id,
      contentHash: version.contentHash,
      fileHash,
    })
    expect(result).toMatchObject({ ok: true, value: { state: "approved", approval: { resumeVersionId: version.id } } })
  })
})

describe("tenant isolation", () => {
  it("never exposes or changes another user's resume", async () => {
    const context = setupResume()
    const { generationId, version } = await generateReady(context)
    const fileHash = context.store.renders[0].fileHash as string

    expect(await context.service.getVersion(OTHER_USER_ID, { resumeVersionId: version.id })).toEqual({
      ok: false,
      error: "not_found",
    })
    expect(await context.service.getDownload(OTHER_USER_ID, { resumeVersionId: version.id })).toEqual({
      ok: false,
      error: "not_found",
    })
    expect(
      await context.service.approve(OTHER_SUBJECT, {
        resumeVersionId: version.id,
        contentHash: version.contentHash,
        fileHash,
      }),
    ).toEqual({ ok: false, error: "not_found" })
    expect(await context.service.editVersion(OTHER_SUBJECT, editFrom(version))).toEqual({ ok: false, error: "not_found" })
    expect(await context.service.retryRender(OTHER_SUBJECT, { resumeVersionId: version.id })).toEqual({
      ok: false,
      error: "not_found",
    })
    expect(await context.service.getRunAccess(OTHER_USER_ID, { generationId })).toEqual({ ok: false, error: "not_found" })
    expect(await context.service.getOverview(OTHER_USER_ID)).toMatchObject({
      ok: true,
      value: { latest: null, generation: null, versions: [] },
    })
    expect(context.store.approvals).toHaveLength(0)
  })
})

describe("preview", () => {
  it("serves the same bytes that were stored and approved", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    const result = await context.service.getPreview(USER_ID, { resumeVersionId: version.id })

    expect(result).toMatchObject({ ok: true, value: { fileHash: context.store.renders[0].fileHash, fileName: "resume-v1.pdf" } })
    expect(result.ok && new TextDecoder().decode(result.value.bytes.slice(0, 5))).toBe("%PDF-")
  })

  it("previews a version whose PDF is not stored yet", async () => {
    const context = setupResume({ storageConfigured: false })
    const started = await context.service.requestGeneration(SUBJECT, REQUEST)
    if (!started.ok || started.value.kind !== "started") throw new Error("generation did not start")
    await context.service.runGeneration(started.value.generation.id)
    const version = context.store.versions[0]

    expect(await context.service.getPreview(USER_ID, { resumeVersionId: version.id })).toMatchObject({ ok: true })
  })

  it("refuses a preview that differs from the stored file", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    context.store.renders[0].fileHash = "0".repeat(64)

    expect(await context.service.getPreview(USER_ID, { resumeVersionId: version.id })).toEqual({
      ok: false,
      error: "hash_mismatch",
    })
  })

  it("never previews another user's version", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    expect(await context.service.getPreview(OTHER_USER_ID, { resumeVersionId: version.id })).toEqual({
      ok: false,
      error: "not_found",
    })
    expect(await context.service.getPreview(USER_ID, { resumeVersionId: "nope" })).toMatchObject({
      ok: false,
      error: "invalid_input",
    })
  })
})

describe("template preview", () => {
  it("draws the first page of the confirmed profile in each template without a model call or a stored version", async () => {
    const context = setupResume()
    for (const templateKey of ["classic", "modern", "compact"] as const) {
      const result = await context.service.getTemplatePreview(SUBJECT, { templateKey, language: "fr" })
      if (!result.ok) throw new Error(result.error)
      expect(result.value.svg.startsWith("<svg")).toBe(true)
      expect(result.value.svg).toContain("Ada Lovelace")
      expect(result.value.svg).toContain("Backend engineer")
      expect(result.value.svg).not.toMatch(/<script|on\w+=/i)
    }
    expect(context.store.versions).toHaveLength(0)
    expect(context.dispatcher.dispatched).toHaveLength(0)
  })

  it("requires a confirmed profile and a known template and language", async () => {
    const context = setupResume()
    expect(await context.service.getTemplatePreview(SUBJECT, { templateKey: "fancy", language: "fr" })).toMatchObject({
      ok: false,
      error: "invalid_input",
    })
    expect(await context.service.getTemplatePreview(SUBJECT, { templateKey: "classic", language: "de" })).toMatchObject({
      ok: false,
      error: "invalid_input",
    })
    context.setProfile(null)
    expect(await context.service.getTemplatePreview(SUBJECT, { templateKey: "classic", language: "en" })).toEqual({
      ok: false,
      error: "profile_not_confirmed",
    })
  })
})

describe("overview", () => {
  it("lists every confirmed fact the editor may include, with fact wording", async () => {
    const context = setupResume()
    const { version } = await generateReady(context)
    await context.service.editVersion(SUBJECT, { ...editFrom(version), skills: [], summary: null })
    const overview = await context.service.getOverview(USER_ID)
    if (!overview.ok) throw new Error("no overview")

    expect(overview.value.latest?.content.skills).toEqual([])
    expect(overview.value.factContent?.skills.length).toBe(PROFILE.facts.skills.length)
    expect(overview.value.factContent?.summary).toMatchObject({ origin: "fact" })
  })

  it("has no fact catalog without a confirmed profile", async () => {
    const context = setupResume()
    context.setProfile(null)
    expect(await context.service.getOverview(USER_ID)).toMatchObject({ ok: true, value: { factContent: null } })
  })
})

describe("downloads and realtime access", () => {
  it("issues a short-lived signed URL for a ready private file", async () => {
    const context = setupResume({ downloadUrlSeconds: 120 })
    const { version } = await generateReady(context)
    const result = await context.service.getDownload(USER_ID, { resumeVersionId: version.id })
    expect(result).toMatchObject({ ok: true, value: { fileHash: context.store.renders[0].fileHash } })
    expect(context.storage.signedUrls).toEqual([{ fileKey: context.store.renders[0].fileKey, lifetimeSeconds: 120 }])
  })

  it("keeps downloads off until a signed URL lifetime is configured", async () => {
    const context = setupResume({ downloadUrlSeconds: null })
    const { version } = await generateReady(context)
    expect(await context.service.getDownload(USER_ID, { resumeVersionId: version.id })).toEqual({
      ok: false,
      error: "download_unavailable",
    })
  })

  it("issues a run-scoped read token only for the owner's active generation", async () => {
    const context = setupResume()
    const started = await context.service.requestGeneration(SUBJECT, REQUEST)
    if (!started.ok || started.value.kind !== "started") throw new Error("not started")
    const access = await context.service.getRunAccess(USER_ID, { generationId: started.value.generation.id })
    expect(access).toMatchObject({ ok: true, value: { runId: started.value.generation.runId } })
    expect(context.runAccess.issued).toEqual([{ runId: started.value.generation.runId, lifetimeSeconds: 900 }])

    await context.service.runGeneration(started.value.generation.id)
    expect(await context.service.getRunAccess(USER_ID, { generationId: started.value.generation.id })).toEqual({
      ok: false,
      error: "not_found",
    })
  })
})
