import "server-only"
import type { DurableDispatcher } from "@/lib/trigger/durable-dispatch"
import type { RunAccessIssuer, RunAccessOutcome } from "@/lib/trigger/run-access"
import type { FileStorage } from "@/lib/uploadthing/file-storage"
import type {
  GenerationRequestOutcome,
  MasterResumeOverview,
  ResumeApprovalRecord,
  ResumeEvent,
  ResumeGate,
  ResumeGenerationFailure,
  ResumeGenerationRecord,
  ResumeGenerationView,
  ResumeKind,
  ResumePreview,
  ResumeProfileSnapshot,
  ResumeRenderFailure,
  ResumeRenderRecord,
  ResumeResult,
  ResumeStage,
  ResumeSubject,
  ResumeTemplatePreview,
  ResumeVersionRecord,
  ResumeVersionView,
  ResumeWordingModel,
} from "@/modules/resume/@types"
import {
  DEFAULT_RESUME_LANGUAGE,
  MASTER_RESUME_KIND,
  RESUME_GENERATION_ACTIVE_STATUSES,
  RESUME_LIMITS,
  RESUME_PDF_CONTENT_TYPE,
  RESUME_RENDER_ACTIVE_STATUSES,
  RESUME_TASK_IDS,
} from "@/modules/resume/constants/resume"
import { DEFAULT_RESUME_TEMPLATE_KEY } from "@/modules/resume/constants/templates"
import {
  composeResumeContent,
  computeGenerationFingerprint,
  computeRenderFingerprint,
  computeResumeContentHash,
  sha256Hex,
  templateRefOf,
} from "@/modules/resume/server/resume-content"
import { applyResumeEdit } from "@/modules/resume/server/resume-edit"
import { renderResumePdf } from "@/modules/resume/server/resume-pdf"
import { renderResumeFirstPageSvg } from "@/modules/resume/server/resume-svg"
import type { ResumeRepository } from "@/modules/resume/server/resume-repository"
import { verifyResumeContent } from "@/modules/resume/server/resume-verification"
import { applyWordingProposal, wordingRequestOf } from "@/modules/resume/server/resume-wording"
import {
  generationRequestSchema,
  resumeApprovalSchema,
  resumeEditSchema,
  resumeGenerationSelectorSchema,
  resumeVersionSelectorSchema,
  templatePreviewSchema,
} from "@/modules/resume/validators/resume"

export type ResumeProfileSource = {
  current(userId: string): Promise<ResumeProfileSnapshot | null>
  version(userId: string, profileVersionId: string): Promise<ResumeProfileSnapshot | null>
}

export type ResumeInferenceGate = {
  allowed(userId: string): Promise<boolean>
}

export type ResumeWording = {
  model: ResumeWordingModel
  modelKey: string
}

export type ResumeServiceOptions = {
  repository: ResumeRepository
  profiles: ResumeProfileSource
  inference: ResumeInferenceGate
  wording: ResumeWording | null
  dispatcher: DurableDispatcher
  storage: FileStorage
  runAccess: RunAccessIssuer
  downloadUrlSeconds: number | null
  runAccessSeconds?: number
  generationsPerHour?: number
  clock?: () => Date
  onEvent?: (event: ResumeEvent) => void
}

export type StageReporter = (stage: ResumeStage) => void

export type DownloadLink = { url: string; expiresAt: Date; fileHash: string }

type Failure<E> = { ok: false; error: E }

const DEFAULT_RUN_ACCESS_SECONDS = 900

const HOUR_MS = 60 * 60 * 1000

export class ResumeTransientError extends Error {
  constructor(reason: string) {
    super(`Resume work is temporarily unavailable: ${reason}`)
    this.name = "ResumeTransientError"
  }
}

export function createResumeService({
  repository,
  profiles,
  inference,
  wording,
  dispatcher,
  storage,
  runAccess,
  downloadUrlSeconds,
  runAccessSeconds = DEFAULT_RUN_ACCESS_SECONDS,
  generationsPerHour = RESUME_LIMITS.generationsPerHour,
  clock = () => new Date(),
  onEvent = () => undefined,
}: ResumeServiceOptions) {
  const kind: ResumeKind = MASTER_RESUME_KIND

  function emit(event: ResumeEvent) {
    try {
      onEvent(event)
    } catch {
      return
    }
  }

  function staleBefore() {
    return new Date(clock().getTime() - RESUME_LIMITS.staleAfterMs)
  }

  function isActiveGeneration(record: ResumeGenerationRecord) {
    return (RESUME_GENERATION_ACTIVE_STATUSES as readonly string[]).includes(record.status)
  }

  function toGenerationView(record: ResumeGenerationRecord): ResumeGenerationView {
    const interrupted = isActiveGeneration(record) && record.updatedAt < staleBefore()
    return {
      id: record.id,
      status: interrupted ? "failed" : record.status,
      stage: interrupted ? "failed" : record.stage,
      templateKey: record.templateKey,
      language: record.language,
      assistance: record.assistance,
      resumeVersionId: record.resumeVersionId,
      failure: interrupted ? "interrupted" : record.failure,
      runId: record.runId,
      startedAt: record.createdAt,
      updatedAt: record.updatedAt,
    }
  }

  async function toVersionView(
    version: ResumeVersionRecord,
    currentProfileId: string | null,
    approvals?: readonly ResumeApprovalRecord[],
  ): Promise<ResumeVersionView> {
    const render = await repository.findRenderForVersion(version.userId, version.id)
    const approvalList = approvals ?? (await repository.listApprovals(version.userId, version.kind))
    const approval = approvalList.find((candidate) => candidate.resumeVersionId === version.id)
    const renderStale =
      render !== null &&
      (RESUME_RENDER_ACTIVE_STATUSES as readonly string[]).includes(render.status) &&
      render.updatedAt < staleBefore()
    return {
      id: version.id,
      version: version.version,
      origin: version.origin,
      assistance: version.assistance,
      template: { key: version.templateKey, version: version.templateVersion },
      language: version.language,
      profileVersion: (await profiles.version(version.userId, version.profileVersionId))?.version ?? 0,
      profileCurrent: currentProfileId === version.profileVersionId,
      content: version.content,
      contentHash: version.contentHash,
      rejectedProposals: version.rejectedProposals,
      createdAt: version.createdAt,
      render:
        render === null
          ? null
          : {
              status: renderStale ? "failed" : render.status,
              fileHash: render.fileHash,
              byteSize: render.byteSize,
              pageCount: render.pageCount,
              failure: renderStale ? "interrupted" : render.failure,
            },
      approvedAt: approval?.approvedAt ?? null,
    }
  }

  async function dispatchRender(render: ResumeRenderRecord): Promise<boolean> {
    const outcome = await dispatcher.dispatch({
      taskId: RESUME_TASK_IDS.render,
      payload: { renderId: render.id },
      workKey: `resume-render-${render.id}-${render.updatedAt.getTime()}`,
      concurrencyKey: render.userId,
    })
    if (outcome.ok) {
      await repository.updateRender(render.id, ["queued"], { status: "queued", runId: outcome.runId })
      return true
    }
    await repository.updateRender(render.id, ["queued"], { status: "failed", failure: "dispatch_failed" })
    emit({ type: "resume.render.failed", renderId: render.id, failure: "dispatch_failed" })
    return false
  }

  async function ensureRenderFor(version: ResumeVersionRecord, dispatch: boolean): Promise<ResumeRenderRecord> {
    const render = await repository.ensureRender({
      userId: version.userId,
      resumeVersionId: version.id,
      renderFingerprint: computeRenderFingerprint(version.contentHash),
    })
    const stale =
      (RESUME_RENDER_ACTIVE_STATUSES as readonly string[]).includes(render.status) && render.updatedAt < staleBefore()
    if (render.status === "failed" || stale) {
      await repository.updateRender(render.id, ["failed", "queued", "rendering"], { status: "queued", failure: null })
      const reset = (await repository.findRender(render.id)) ?? render
      if (dispatch) await dispatchRender(reset)
      return reset
    }
    if (dispatch && render.status === "queued" && render.runId === null) await dispatchRender(render)
    return render
  }

  async function requestGeneration(
    subject: ResumeSubject,
    input: unknown,
  ): Promise<ResumeResult<GenerationRequestOutcome>> {
    const parsed = generationRequestSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { request: "required" } }
    const request = parsed.data
    if (request.assistance === "ai" && wording === null) return { ok: false, error: "assist_not_configured" }

    try {
      const profile = await profiles.current(subject.userId)
      if (profile === null) return { ok: false, error: "profile_not_confirmed" }

      const fingerprint = computeGenerationFingerprint({
        kind,
        profileContentHash: profile.contentHash,
        request,
        holderName: subject.holderName,
        modelKey: wording?.modelKey ?? null,
      })

      const existing = await repository.findVersionByFingerprint(subject.userId, fingerprint)
      if (existing !== null && existing.profileVersionId === profile.id) {
        await ensureRenderFor(existing, true)
        emit({ type: "resume.generation.reused", resumeVersionId: existing.id })
        return { ok: true, value: { kind: "reused", version: await toVersionView(existing, profile.id) } }
      }

      await repository.failStaleGenerations(subject.userId, kind, staleBefore())
      const active = await repository.findActiveGeneration(subject.userId, kind)
      if (active !== null) {
        if (active.fingerprint === fingerprint) {
          return { ok: true, value: { kind: "in_progress", generation: toGenerationView(active) } }
        }
        return { ok: false, error: "generation_in_progress" }
      }

      if (request.assistance === "ai") {
        const recent = await repository.countGenerationsSince(
          subject.userId,
          new Date(clock().getTime() - HOUR_MS),
          "ai",
        )
        if (recent >= generationsPerHour) return { ok: false, error: "rate_limited" }
      }

      const generation = await repository.insertGeneration({
        ...request,
        userId: subject.userId,
        kind,
        templateVersion: templateRefOf(request.templateKey).version,
        fingerprint,
        profileVersionId: profile.id,
        holderName: subject.holderName,
        sessionId: subject.sessionId,
      })
      if (generation === null) return { ok: false, error: "generation_in_progress" }

      const dispatch = await dispatcher.dispatch({
        taskId: RESUME_TASK_IDS.generate,
        payload: { generationId: generation.id },
        workKey: `resume-generation-${generation.id}`,
        concurrencyKey: subject.userId,
      })
      if (!dispatch.ok) {
        await repository.updateGeneration(generation.id, ["queued"], {
          status: "failed",
          stage: "failed",
          failure: "dispatch_failed",
        })
        emit({ type: "resume.generation.failed", generationId: generation.id, failure: "dispatch_failed" })
        return { ok: false, error: "generation_unavailable" }
      }

      await repository.updateGeneration(generation.id, ["queued"], { runId: dispatch.runId })
      emit({ type: "resume.generation.requested", generationId: generation.id, assistance: request.assistance })
      return {
        ok: true,
        value: { kind: "started", generation: toGenerationView({ ...generation, runId: dispatch.runId }) },
      }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function failGeneration(generationId: string, failure: ResumeGenerationFailure) {
    const changed = await repository.updateGeneration(generationId, RESUME_GENERATION_ACTIVE_STATUSES, {
      status: "failed",
      stage: "failed",
      failure,
    })
    if (changed) emit({ type: "resume.generation.failed", generationId, failure })
  }

  async function failRender(renderId: string, failure: ResumeRenderFailure) {
    const changed = await repository.updateRender(renderId, RESUME_RENDER_ACTIVE_STATUSES, { status: "failed", failure })
    if (changed) emit({ type: "resume.render.failed", renderId, failure })
  }

  async function nextVersionNumber(userId: string) {
    const versions = await repository.listVersions(userId, kind)
    return (versions.at(-1)?.version ?? 0) + 1
  }

  async function insertGeneratedVersion(
    generation: ResumeGenerationRecord,
    profile: ResumeProfileSnapshot,
    content: ResumeVersionRecord["content"],
    rejectedProposals: number,
  ): Promise<ResumeVersionRecord> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const inserted = await repository.insertVersion({
        userId: generation.userId,
        kind,
        version: await nextVersionNumber(generation.userId),
        parentVersionId: null,
        origin: "generated",
        assistance: generation.assistance,
        templateKey: generation.templateKey,
        templateVersion: generation.templateVersion,
        language: generation.language,
        profileVersionId: profile.id,
        profileContentHash: profile.contentHash,
        content,
        contentHash: computeResumeContentHash(content),
        fingerprint: generation.fingerprint,
        rejectedProposals,
        sessionId: generation.sessionId,
      })
      if (inserted !== null) return inserted
      const existing = await repository.findVersionByFingerprint(generation.userId, generation.fingerprint)
      if (existing !== null) return existing
    }
    throw new ResumeTransientError("version_conflict")
  }

  async function composeWithWording(
    generation: ResumeGenerationRecord,
    profile: ResumeProfileSnapshot,
    report: StageReporter,
  ): Promise<{ content: ResumeVersionRecord["content"]; rejected: number } | Failure<ResumeGenerationFailure>> {
    const base = composeResumeContent({
      kind,
      profile,
      holderName: generation.holderName,
      request: { templateKey: generation.templateKey, language: generation.language, assistance: generation.assistance },
    })
    if (generation.assistance === "none") return { content: base, rejected: 0 }
    if (wording === null) return { ok: false, error: "assist_unavailable" }
    if (!(await inference.allowed(generation.userId))) return { ok: false, error: "consent_required" }

    report("assisting")
    await repository.updateGeneration(generation.id, ["generating"], { stage: "assisting" })
    const output = await wording.model(wordingRequestOf(base, profile.facts))
    const outcome = applyWordingProposal(base, profile.facts, output)
    if (outcome === null) return { content: base, rejected: 1 }
    for (const rejection of outcome.rejected) emit({ type: "resume.proposal.rejected", ...rejection })
    return { content: outcome.content, rejected: outcome.rejected.length }
  }

  async function renderNow(render: ResumeRenderRecord, version: ResumeVersionRecord, report: StageReporter) {
    if (render.status === "ready") return { ok: true as const, render }
    if (!(await repository.updateRender(render.id, ["queued", "rendering"], { status: "rendering", failure: null }))) {
      const current = await repository.findRender(render.id)
      if (current?.status === "ready") return { ok: true as const, render: current }
      return { ok: false as const, failure: current?.failure ?? ("render_failed" as const) }
    }

    report("rendering")
    const reusable = await repository.findReadyRenderByFingerprint(version.userId, render.renderFingerprint)
    if (reusable !== null && reusable.fileKey !== null && reusable.fileHash !== null) {
      const file = {
        fileKey: reusable.fileKey,
        fileHash: reusable.fileHash,
        byteSize: reusable.byteSize ?? 0,
        pageCount: reusable.pageCount ?? 0,
      }
      await repository.updateRender(render.id, ["rendering"], { status: "ready", file })
      emit({ type: "resume.render.ready", renderId: render.id, reused: true, pageCount: file.pageCount })
      return { ok: true as const, render: { ...render, ...file, status: "ready" as const } }
    }

    let rendered: ReturnType<typeof renderResumePdf>
    try {
      rendered = renderResumePdf(version.content, version.createdAt)
    } catch {
      await failRender(render.id, "render_failed")
      return { ok: false as const, failure: "render_failed" as const }
    }

    report("storing")
    const upload = await storage.uploadPrivateFile({
      name: `resume-v${version.version}-${version.contentHash.slice(0, 12)}.pdf`,
      contentType: RESUME_PDF_CONTENT_TYPE,
      bytes: rendered.bytes,
    })
    if (!upload.ok && upload.reason === "unavailable") throw new ResumeTransientError("storage_unavailable")
    if (!upload.ok) {
      const failure: ResumeRenderFailure = upload.reason === "unconfigured" ? "storage_unconfigured" : "storage_failed"
      await failRender(render.id, failure)
      return { ok: false as const, failure }
    }

    const file = {
      fileKey: upload.fileKey,
      fileHash: sha256Hex(rendered.bytes),
      byteSize: rendered.bytes.byteLength,
      pageCount: rendered.pageCount,
    }
    await repository.updateRender(render.id, ["rendering"], { status: "ready", file })
    emit({ type: "resume.render.ready", renderId: render.id, reused: false, pageCount: file.pageCount })
    return { ok: true as const, render: { ...render, ...file, status: "ready" as const } }
  }

  async function runGeneration(generationId: string, report: StageReporter = () => undefined) {
    const generation = await repository.findGeneration(generationId)
    if (generation === null || !isActiveGeneration(generation)) return
    if (!(await repository.updateGeneration(generation.id, RESUME_GENERATION_ACTIVE_STATUSES, {
      status: generation.resumeVersionId === null ? "generating" : "rendering",
      stage: "composing",
    }))) return
    report("composing")

    let version: ResumeVersionRecord | null =
      generation.resumeVersionId === null ? null : await repository.findVersion(generation.userId, generation.resumeVersionId)

    if (version === null) {
      const [profile, current] = await Promise.all([
        profiles.version(generation.userId, generation.profileVersionId),
        profiles.current(generation.userId),
      ])
      if (profile === null || current?.id !== profile.id) return failGeneration(generation.id, "profile_changed")

      const composed = await composeWithWording({ ...generation, status: "generating" }, profile, report)
      if ("ok" in composed) return failGeneration(generation.id, composed.error)

      report("verifying")
      await repository.updateGeneration(generation.id, ["generating"], { stage: "verifying" })
      if (Object.keys(verifyResumeContent(composed.content, profile.facts)).length > 0) {
        return failGeneration(generation.id, "verification_failed")
      }

      version = await insertGeneratedVersion(generation, profile, composed.content, composed.rejected)
      await repository.updateGeneration(generation.id, ["generating"], {
        status: "rendering",
        stage: "rendering",
        resumeVersionId: version.id,
      })
    }

    const render = await ensureRenderFor(version, false)
    const rendered = await renderNow(render, version, report)
    if (!rendered.ok) return failGeneration(generation.id, "render_failed")

    if (await repository.updateGeneration(generation.id, ["rendering"], { status: "ready", stage: "ready" })) {
      report("ready")
      emit({
        type: "resume.generation.ready",
        generationId: generation.id,
        resumeVersionId: version.id,
        rejectedProposals: version.rejectedProposals,
      })
    }
  }

  async function runRender(renderId: string, report: StageReporter = () => undefined) {
    const render = await repository.findRender(renderId)
    if (render === null || render.status === "ready") return
    const version = await repository.findVersion(render.userId, render.resumeVersionId)
    if (version === null) return failRender(renderId, "render_failed")
    const outcome = await renderNow(render, version, report)
    if (outcome.ok) report("ready")
  }

  async function editVersion(subject: ResumeSubject, input: unknown): Promise<ResumeResult<ResumeVersionView>> {
    const parsed = resumeEditSchema.safeParse(input)
    if (!parsed.success) {
      return {
        ok: false,
        error: "invalid_input",
        issues: Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), "required" as const])),
      }
    }
    const edit = parsed.data

    try {
      const versions = await repository.listVersions(subject.userId, kind)
      const base = versions.find((candidate) => candidate.id === edit.baseVersionId)
      if (base === undefined) return { ok: false, error: "not_found" }
      if (base.contentHash !== edit.baseContentHash) return { ok: false, error: "version_conflict" }

      const profile = await profiles.current(subject.userId)
      if (profile === null) return { ok: false, error: "profile_not_confirmed" }
      if (profile.id !== base.profileVersionId) return { ok: false, error: "profile_changed" }

      const applied = applyResumeEdit(base.content, profile, edit)
      if (!applied.ok) return { ok: false, error: "invalid_input", issues: applied.issues }
      const issues = verifyResumeContent(applied.content, profile.facts)
      if (Object.keys(issues).length > 0) return { ok: false, error: "unsupported_claims", issues }

      const contentHash = computeResumeContentHash(applied.content)
      if (contentHash === base.contentHash) return { ok: true, value: await toVersionView(base, profile.id) }

      const recorded = await repository.insertVersion({
        userId: subject.userId,
        kind,
        version: (versions.at(-1)?.version ?? base.version) + 1,
        parentVersionId: base.id,
        origin: "edited",
        assistance: base.assistance,
        templateKey: applied.content.template.key,
        templateVersion: applied.content.template.version,
        language: applied.content.language,
        profileVersionId: profile.id,
        profileContentHash: profile.contentHash,
        content: applied.content,
        contentHash,
        fingerprint: null,
        rejectedProposals: 0,
        sessionId: subject.sessionId,
      })
      if (recorded === null) return { ok: false, error: "version_conflict" }

      emit({ type: "resume.version.edited", resumeVersionId: recorded.id, version: recorded.version })
      await ensureRenderFor(recorded, true)
      return { ok: true, value: await toVersionView(recorded, profile.id) }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function retryRender(subject: ResumeSubject, input: unknown): Promise<ResumeResult<ResumeVersionView>> {
    const parsed = resumeVersionSelectorSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { resumeVersionId: "required" } }
    try {
      const version = await repository.findVersion(subject.userId, parsed.data.resumeVersionId)
      if (version === null) return { ok: false, error: "not_found" }
      await ensureRenderFor(version, true)
      const profile = await profiles.current(subject.userId)
      return { ok: true, value: await toVersionView(version, profile?.id ?? null) }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function gateFor(userId: string, currentProfileId: string | null, approvals: readonly ResumeApprovalRecord[]) {
    const latest = approvals.at(-1)
    if (latest === undefined) return { state: "not_approved", approval: null } satisfies ResumeGate
    return {
      state: latest.profileVersionId === currentProfileId ? "approved" : "invalidated",
      approval: {
        resumeVersionId: latest.resumeVersionId,
        contentHash: latest.contentHash,
        fileHash: latest.fileHash,
        approvedAt: latest.approvedAt,
      },
    } satisfies ResumeGate
  }

  async function approve(subject: ResumeSubject, input: unknown): Promise<ResumeResult<ResumeGate>> {
    const parsed = resumeApprovalSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { approval: "required" } }
    const request = parsed.data

    try {
      const version = await repository.findVersion(subject.userId, request.resumeVersionId)
      if (version === null) return { ok: false, error: "not_found" }
      if (version.contentHash !== request.contentHash) return { ok: false, error: "hash_mismatch" }

      const profile = await profiles.current(subject.userId)
      if (profile === null) return { ok: false, error: "profile_not_confirmed" }
      if (profile.id !== version.profileVersionId) return { ok: false, error: "profile_changed" }

      const render = await repository.findRenderForVersion(subject.userId, version.id)
      if (render === null || render.status !== "ready" || render.fileHash === null) {
        return { ok: false, error: "render_not_ready" }
      }
      if (render.fileHash !== request.fileHash) return { ok: false, error: "hash_mismatch" }

      if (computeResumeContentHash(version.content) !== version.contentHash) return { ok: false, error: "hash_mismatch" }
      const issues = verifyResumeContent(version.content, profile.facts)
      if (Object.keys(issues).length > 0) return { ok: false, error: "unsupported_claims", issues }

      const recorded = await repository.insertApproval({
        userId: subject.userId,
        kind,
        resumeVersionId: version.id,
        contentHash: version.contentHash,
        fileHash: render.fileHash,
        profileVersionId: profile.id,
        sessionId: subject.sessionId,
      })
      if (recorded !== null) {
        emit({ type: "resume.approved", approvalId: recorded.id, resumeVersionId: version.id, version: version.version })
      }
      const approvals = await repository.listApprovals(subject.userId, kind)
      return { ok: true, value: await gateFor(subject.userId, profile.id, approvals) }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function getGate(userId: string): Promise<ResumeResult<ResumeGate>> {
    try {
      const [profile, approvals] = await Promise.all([profiles.current(userId), repository.listApprovals(userId, kind)])
      return { ok: true, value: await gateFor(userId, profile?.id ?? null, approvals) }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function getOverview(userId: string): Promise<ResumeResult<MasterResumeOverview>> {
    try {
      const [profile, approvals, versions, generation] = await Promise.all([
        profiles.current(userId),
        repository.listApprovals(userId, kind),
        repository.listVersions(userId, kind),
        repository.latestGeneration(userId, kind),
      ])
      const latest = versions.at(-1)
      const approvedIds = new Set(approvals.map((approval) => approval.resumeVersionId))
      return {
        ok: true,
        value: {
          gate: await gateFor(userId, profile?.id ?? null, approvals),
          latest: latest === undefined ? null : await toVersionView(latest, profile?.id ?? null, approvals),
          factContent: profile === null ? null : factContentOf(profile, latest),
          generation: generation === null ? null : toGenerationView(generation),
          versions: versions.map((version) => ({
            id: version.id,
            version: version.version,
            origin: version.origin,
            createdAt: version.createdAt,
            approved: approvedIds.has(version.id),
          })),
        },
      }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  function factContentOf(profile: ResumeProfileSnapshot, latest: ResumeVersionRecord | undefined) {
    return composeResumeContent({
      kind,
      profile,
      holderName: latest?.content.holderName ?? null,
      request: {
        templateKey: latest?.templateKey ?? DEFAULT_RESUME_TEMPLATE_KEY,
        language: latest?.language ?? DEFAULT_RESUME_LANGUAGE,
        assistance: "none",
      },
    })
  }

  async function getPreview(userId: string, input: unknown): Promise<ResumeResult<ResumePreview>> {
    const parsed = resumeVersionSelectorSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { resumeVersionId: "required" } }
    try {
      const version = await repository.findVersion(userId, parsed.data.resumeVersionId)
      if (version === null) return { ok: false, error: "not_found" }
      const rendered = renderResumePdf(version.content, version.createdAt)
      const fileHash = sha256Hex(rendered.bytes)
      const render = await repository.findRenderForVersion(userId, version.id)
      if (render?.status === "ready" && render.fileHash !== null && render.fileHash !== fileHash) {
        return { ok: false, error: "hash_mismatch" }
      }
      return {
        ok: true,
        value: {
          bytes: rendered.bytes,
          fileHash,
          pageCount: rendered.pageCount,
          fileName: `resume-v${version.version}.pdf`,
        },
      }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function getTemplatePreview(
    subject: ResumeSubject,
    input: unknown,
  ): Promise<ResumeResult<ResumeTemplatePreview>> {
    const parsed = templatePreviewSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { templateKey: "required" } }
    try {
      const profile = await profiles.current(subject.userId)
      if (profile === null) return { ok: false, error: "profile_not_confirmed" }
      const content = composeResumeContent({
        kind,
        profile,
        holderName: subject.holderName,
        request: { ...parsed.data, assistance: "none" },
      })
      return { ok: true, value: { svg: renderResumeFirstPageSvg(content) } }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function getVersion(userId: string, input: unknown): Promise<ResumeResult<ResumeVersionView>> {
    const parsed = resumeVersionSelectorSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { resumeVersionId: "required" } }
    try {
      const version = await repository.findVersion(userId, parsed.data.resumeVersionId)
      if (version === null) return { ok: false, error: "not_found" }
      const profile = await profiles.current(userId)
      return { ok: true, value: await toVersionView(version, profile?.id ?? null) }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function getDownload(userId: string, input: unknown): Promise<ResumeResult<DownloadLink>> {
    const parsed = resumeVersionSelectorSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { resumeVersionId: "required" } }
    if (downloadUrlSeconds === null) return { ok: false, error: "download_unavailable" }
    try {
      const render = await repository.findRenderForVersion(userId, parsed.data.resumeVersionId)
      if (render === null) return { ok: false, error: "not_found" }
      if (render.status !== "ready" || render.fileKey === null || render.fileHash === null) {
        return { ok: false, error: "render_not_ready" }
      }
      const signed = await storage.createSignedUrl(render.fileKey, downloadUrlSeconds)
      if (!signed.ok) return { ok: false, error: "download_unavailable" }
      return { ok: true, value: { url: signed.url, expiresAt: signed.expiresAt, fileHash: render.fileHash } }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  async function getRunAccess(
    userId: string,
    input: unknown,
  ): Promise<ResumeResult<Extract<RunAccessOutcome, { ok: true }>>> {
    const parsed = resumeGenerationSelectorSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input", issues: { generationId: "required" } }
    try {
      const generation = await repository.findGeneration(parsed.data.generationId)
      if (generation === null || generation.userId !== userId) return { ok: false, error: "not_found" }
      if (!isActiveGeneration(generation) || generation.runId === null) return { ok: false, error: "not_found" }
      const access = await runAccess.issueReadToken(generation.runId, runAccessSeconds)
      if (!access.ok) return { ok: false, error: "generation_unavailable" }
      return { ok: true, value: access }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
  }

  return {
    requestGeneration,
    runGeneration,
    runRender,
    failGeneration,
    failRender,
    editVersion,
    retryRender,
    approve,
    getGate,
    getOverview,
    getVersion,
    getPreview,
    getTemplatePreview,
    getDownload,
    getRunAccess,
  }
}

export type ResumeService = ReturnType<typeof createResumeService>
