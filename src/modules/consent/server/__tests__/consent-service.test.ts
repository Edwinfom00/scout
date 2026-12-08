import { describe, expect, it, vi } from "vitest"
import type { ConsentChange, LegalDocumentVersion } from "@/modules/consent/@types"
import { createConsentService } from "@/modules/consent/server/consent-service"
import {
  acceptInputFor,
  createMemoryConsentRepository,
  makeAcceptance,
  makeVersion,
  OTHER_USER_ID,
  SESSION_ID,
  USER_ID,
} from "./fixtures"

const NOW = new Date("2026-06-01T00:00:00.000Z")
const SUBJECT = { userId: USER_ID, sessionId: SESSION_ID }

function setup({
  versions = [makeVersion({ version: "1.0.0" })],
  allowDraftAcceptance = false,
  repository = createMemoryConsentRepository(),
}: {
  versions?: LegalDocumentVersion[]
  allowDraftAcceptance?: boolean
  repository?: ReturnType<typeof createMemoryConsentRepository>
} = {}) {
  const changes: ConsentChange[] = []
  const registry = { ai_delegation_agreement: versions, privacy_notice: [] }
  const clock = vi.fn(() => NOW)
  const service = createConsentService({
    repository,
    registry,
    aiProcessingNotices: [],
    aiProcessingDisclosures: {},
    allowDraftAcceptance,
    clock,
    onChange: (change) => {
      changes.push(change)
    },
  })
  return { service, repository, changes, registry, clock }
}

describe("accept", () => {
  it("records an affirmative acceptance of the exact current version", async () => {
    const { service, repository, changes, registry } = setup()
    const document = registry.ai_delegation_agreement[0]

    const result = await service.accept(SUBJECT, acceptInputFor(document), "web_review_form")

    expect(result.ok).toBe(true)
    expect(repository.records).toHaveLength(1)
    expect(repository.records[0]).toMatchObject({
      userId: USER_ID,
      sessionId: SESSION_ID,
      documentVersion: "1.0.0",
      documentStatus: "published",
      contentHash: document.contentHash,
      captureMethod: "web_review_form",
      acknowledgedSectionIds: ["scope", "revocation"],
    })
    expect(changes).toEqual([
      expect.objectContaining({ type: "consent.legal.accepted", userId: USER_ID }),
    ])
  })

  it.each([
    ["missing affirmation", { affirmed: undefined }],
    ["false affirmation", { affirmed: false }],
    ["unknown document kind", { documentKind: "service_terms" }],
    ["malformed hash", { contentHash: "abc" }],
    ["unexpected field", { userId: OTHER_USER_ID }],
    ["unknown acknowledged section", { acknowledgedSectionIds: ["scope", "revocation", "nope"] }],
  ])("rejects %s as invalid input", async (_label, overrides) => {
    const { service, repository, registry } = setup()
    const result = await service.accept(
      SUBJECT,
      acceptInputFor(registry.ai_delegation_agreement[0], overrides),
      "web_review_form",
    )
    expect(result).toEqual({ ok: false, error: "invalid_input" })
    expect(repository.records).toHaveLength(0)
  })

  it("rejects a version that is not current", async () => {
    const { service, registry } = setup()
    const result = await service.accept(
      SUBJECT,
      acceptInputFor(registry.ai_delegation_agreement[0], { version: "0.9.0" }),
      "web_review_form",
    )
    expect(result).toEqual({ ok: false, error: "version_not_current" })
  })

  it("rejects text that differs from the current version", async () => {
    const { service, registry } = setup()
    const result = await service.accept(
      SUBJECT,
      acceptInputFor(registry.ai_delegation_agreement[0], { contentHash: "0".repeat(64) }),
      "web_review_form",
    )
    expect(result).toEqual({ ok: false, error: "content_hash_mismatch" })
  })

  it("requires every mandatory acknowledgement", async () => {
    const { service, registry } = setup()
    const result = await service.accept(
      SUBJECT,
      acceptInputFor(registry.ai_delegation_agreement[0], { acknowledgedSectionIds: ["scope"] }),
      "web_review_form",
    )
    expect(result).toEqual({ ok: false, error: "acknowledgements_incomplete" })
  })

  it("refuses a draft agreement unless draft acceptance is enabled", async () => {
    const draft = makeVersion({ version: "0.1.0-draft", status: "draft" })
    const strict = setup({ versions: [draft] })
    expect(await strict.service.accept(SUBJECT, acceptInputFor(draft), "web_review_form")).toEqual({
      ok: false,
      error: "document_unavailable",
    })

    const development = setup({ versions: [draft], allowDraftAcceptance: true })
    const result = await development.service.accept(SUBJECT, acceptInputFor(draft), "web_review_form")
    expect(result.ok).toBe(true)
    expect(development.repository.records[0].documentStatus).toBe("draft")
  })

  it("returns the existing acceptance instead of duplicating it", async () => {
    const { service, repository, changes, registry } = setup()
    const input = acceptInputFor(registry.ai_delegation_agreement[0])
    await service.accept(SUBJECT, input, "web_review_form")
    const second = await service.accept(SUBJECT, input, "web_review_form")
    expect(second.ok).toBe(true)
    expect(repository.records).toHaveLength(1)
    expect(changes).toHaveLength(1)
  })

  it("records a new acceptance when re-consenting after withdrawal", async () => {
    const { service, repository, registry } = setup()
    const input = acceptInputFor(registry.ai_delegation_agreement[0])
    await service.accept(SUBJECT, input, "web_review_form")
    await service.revoke(USER_ID, { documentKind: "ai_delegation_agreement" })
    await service.accept(SUBJECT, input, "web_review_form")
    expect(repository.records).toHaveLength(2)
    expect(await service.evaluate(USER_ID, "platform_access")).toMatchObject({ outcome: "satisfied" })
  })

  it("fails closed when the store is unavailable", async () => {
    const repository = createMemoryConsentRepository()
    repository.failing = true
    const { service, registry } = setup({ repository })
    expect(
      await service.accept(SUBJECT, acceptInputFor(registry.ai_delegation_agreement[0]), "web_review_form"),
    ).toEqual({ ok: false, error: "consent_store_unavailable" })
  })

  it("keeps the acceptance when the change sink fails", async () => {
    const onChangeFailure = vi.fn()
    const versions = [makeVersion({ version: "1.0.0" })]
    const service = createConsentService({
      repository: createMemoryConsentRepository(),
      registry: { ai_delegation_agreement: versions, privacy_notice: [] },
      aiProcessingNotices: [],
      aiProcessingDisclosures: {},
      allowDraftAcceptance: false,
      clock: () => NOW,
      onChange: () => {
        throw new Error("sink down")
      },
      onChangeFailure,
    })
    const result = await service.accept(SUBJECT, acceptInputFor(versions[0]), "web_review_form")
    expect(result.ok).toBe(true)
    expect(onChangeFailure).toHaveBeenCalledOnce()
    expect(await service.evaluate(USER_ID, "agent_activation")).toMatchObject({ outcome: "satisfied" })
  })
})

describe("revoke", () => {
  it("withdraws the latest acceptance and closes every gate immediately", async () => {
    const { service, changes, registry } = setup()
    await service.accept(SUBJECT, acceptInputFor(registry.ai_delegation_agreement[0]), "web_review_form")

    const result = await service.revoke(USER_ID, { documentKind: "ai_delegation_agreement" })

    expect(result.ok && result.value.revocation).toMatchObject({ actor: "user", reason: "user_withdrawn" })
    expect(changes.at(-1)).toMatchObject({ type: "consent.legal.withdrawn", actor: "user" })
    for (const operation of ["platform_access", "external_connection", "agent_activation"] as const) {
      expect(await service.evaluate(USER_ID, operation)).toEqual({
        operation,
        outcome: "denied",
        denials: [{ documentKind: "ai_delegation_agreement", reason: "withdrawn" }],
      })
    }
  })

  it("reports nothing to revoke without an active acceptance", async () => {
    const { service, registry } = setup()
    expect(await service.revoke(USER_ID, { documentKind: "ai_delegation_agreement" })).toEqual({
      ok: false,
      error: "nothing_to_revoke",
    })
    await service.accept(SUBJECT, acceptInputFor(registry.ai_delegation_agreement[0]), "web_review_form")
    await service.revoke(USER_ID, { documentKind: "ai_delegation_agreement" })
    expect(await service.revoke(USER_ID, { documentKind: "ai_delegation_agreement" })).toEqual({
      ok: false,
      error: "nothing_to_revoke",
    })
  })

  it("rejects malformed input", async () => {
    const { service } = setup()
    expect(await service.revoke(USER_ID, { documentKind: "everything" })).toEqual({
      ok: false,
      error: "invalid_input",
    })
  })

  it("cannot revoke another user's acceptance", async () => {
    const { service, repository, registry } = setup()
    await service.accept(SUBJECT, acceptInputFor(registry.ai_delegation_agreement[0]), "web_review_form")
    expect(await service.revoke(OTHER_USER_ID, { documentKind: "ai_delegation_agreement" })).toEqual({
      ok: false,
      error: "nothing_to_revoke",
    })
    expect(repository.records[0].revocation).toBeNull()
  })
})

describe("evaluate", () => {
  it("denies every gated operation before acceptance", async () => {
    const { service } = setup()
    for (const operation of ["platform_access", "external_connection", "agent_activation"] as const) {
      expect(await service.evaluate(USER_ID, operation)).toMatchObject({ outcome: "denied" })
    }
  })

  it("isolates users", async () => {
    const { service, registry } = setup()
    await service.accept(SUBJECT, acceptInputFor(registry.ai_delegation_agreement[0]), "web_review_form")
    expect(await service.evaluate(OTHER_USER_ID, "platform_access")).toMatchObject({ outcome: "denied" })
  })

  it("requires re-consent once a material version becomes effective", async () => {
    const v1 = makeVersion({ version: "1.0.0" })
    const v2 = makeVersion({ version: "2.0.0", effectiveAt: "2026-07-01T00:00:00.000Z" })
    const { service, clock } = setup({ versions: [v1, v2] })
    await service.accept(SUBJECT, acceptInputFor(v1), "web_review_form")
    expect(await service.evaluate(USER_ID, "platform_access")).toMatchObject({ outcome: "satisfied" })

    clock.mockReturnValue(new Date("2026-07-02T00:00:00.000Z"))

    expect(await service.evaluate(USER_ID, "platform_access")).toEqual({
      operation: "platform_access",
      outcome: "denied",
      denials: [{ documentKind: "ai_delegation_agreement", reason: "reconsent_required" }],
    })
    expect(
      await service.accept(SUBJECT, acceptInputFor(v1), "web_review_form"),
    ).toEqual({ ok: false, error: "version_not_current" })
    expect((await service.accept(SUBJECT, acceptInputFor(v2), "web_review_form")).ok).toBe(true)
    expect(await service.evaluate(USER_ID, "platform_access")).toMatchObject({ outcome: "satisfied" })
  })

  it("fails closed when the store is unavailable", async () => {
    const repository = createMemoryConsentRepository()
    repository.failing = true
    const { service } = setup({ repository })
    expect(await service.evaluate(USER_ID, "agent_activation")).toEqual({
      operation: "agent_activation",
      outcome: "denied",
      denials: [{ documentKind: null, reason: "consent_store_unavailable" }],
    })
  })

  it("does not let a draft acceptance open gates once drafts are disabled", async () => {
    const draft = makeVersion({ version: "0.1.0-draft", status: "draft" })
    const repository = createMemoryConsentRepository([makeAcceptance(draft)])
    const { service } = setup({ versions: [draft], repository })
    expect(await service.evaluate(USER_ID, "platform_access")).toMatchObject({
      outcome: "denied",
      denials: [{ reason: "document_unavailable" }],
    })
  })
})

describe("history and export", () => {
  it("lists acceptances and withdrawals newest first", async () => {
    const { service, registry } = setup()
    const input = acceptInputFor(registry.ai_delegation_agreement[0])
    await service.accept(SUBJECT, input, "web_review_form")
    await service.revoke(USER_ID, { documentKind: "ai_delegation_agreement" })
    await service.accept(SUBJECT, input, "web_review_form")

    const result = await service.history(USER_ID)

    expect(result.ok && result.value.map((record) => record.revocation === null)).toEqual([true, false])
  })

  it("exports the current version with its hash and any registered prior version", () => {
    const v1 = makeVersion({ version: "1.0.0" })
    const v2 = makeVersion({ version: "2.0.0", effectiveAt: "2026-05-01T00:00:00.000Z" })
    const { service } = setup({ versions: [v1, v2] })
    expect(service.exportDocument("ai_delegation_agreement")).toMatchObject({
      version: "2.0.0",
      contentHash: v2.contentHash,
      fileName: "scout-ai-delegation-agreement-2.0.0.md",
    })
    expect(service.exportDocument("ai_delegation_agreement", "1.0.0")?.contentHash).toBe(v1.contentHash)
    expect(service.exportDocument("ai_delegation_agreement", "9.0.0")).toBeNull()
  })
})
