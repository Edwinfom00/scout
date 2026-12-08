import { describe, expect, it } from "vitest"
import type { AiProcessingNoticeVersion, ConsentChange } from "@/modules/consent/@types"
import { createConsentService } from "@/modules/consent/server/consent-service"
import {
  AI_DISCLOSURE,
  createMemoryConsentRepository,
  makeAiDecision,
  makeAiNotice,
  OTHER_USER_ID,
  SESSION_ID,
  USER_ID,
} from "./fixtures"

const NOW = new Date("2026-06-01T00:00:00.000Z")
const SUBJECT = { userId: USER_ID, sessionId: SESSION_ID }

function setup({
  notices = [makeAiNotice({ version: "1.0.0" })],
  allowDraftAcceptance = false,
  repository = createMemoryConsentRepository(),
  disclosures,
}: {
  notices?: AiProcessingNoticeVersion[]
  allowDraftAcceptance?: boolean
  repository?: ReturnType<typeof createMemoryConsentRepository>
  disclosures?: Record<string, typeof AI_DISCLOSURE>
} = {}) {
  const changes: ConsentChange[] = []
  const service = createConsentService({
    repository,
    registry: { ai_delegation_agreement: [], privacy_notice: [] },
    aiProcessingNotices: notices,
    aiProcessingDisclosures:
      disclosures ?? Object.fromEntries(notices.map((notice) => [notice.version, AI_DISCLOSURE])),
    allowDraftAcceptance,
    clock: () => NOW,
    onChange: (change) => {
      changes.push(change)
    },
  })
  return { service, repository, changes, notice: notices.at(-1)! }
}

function inputFor(notice: AiProcessingNoticeVersion, overrides: Record<string, unknown> = {}) {
  return {
    noticeVersion: notice.version,
    noticeContentHash: notice.contentHash,
    decision: "granted",
    ...overrides,
  }
}

describe("recordAiProcessingDecision", () => {
  it.each(["granted", "declined"] as const)(
    "records a %s decision with the disclosure shown",
    async (decision) => {
      const { service, repository, changes, notice } = setup()

      const result = await service.recordAiProcessingDecision(
        SUBJECT,
        inputFor(notice, { decision }),
        "web_review_form",
      )

      expect(result.ok).toBe(true)
      expect(repository.decisions).toHaveLength(1)
      expect(repository.decisions[0]).toMatchObject({
        userId: USER_ID,
        sessionId: SESSION_ID,
        noticeVersion: "1.0.0",
        noticeContentHash: notice.contentHash,
        providersDisclosed: AI_DISCLOSURE.providers,
        purposes: AI_DISCLOSURE.purposes,
        decision,
      })
      expect(changes).toEqual([
        expect.objectContaining({ type: "consent.ai_processing.decided", decision, userId: USER_ID }),
      ])
      expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
        ok: true,
        value: { state: decision },
      })
    },
  )

  it.each([
    ["no decision", { decision: undefined }],
    ["an unknown decision", { decision: "maybe" }],
    ["a client-supplied user", { userId: OTHER_USER_ID }],
    ["a malformed hash", { noticeContentHash: "abc" }],
  ])("rejects %s", async (_label, overrides) => {
    const { service, repository, notice } = setup()
    expect(
      await service.recordAiProcessingDecision(SUBJECT, inputFor(notice, overrides), "web_review_form"),
    ).toEqual({ ok: false, error: "invalid_input" })
    expect(repository.decisions).toHaveLength(0)
  })

  it("refuses a decision on a version that is not current", async () => {
    const { service, notice } = setup()
    expect(
      await service.recordAiProcessingDecision(
        SUBJECT,
        inputFor(notice, { noticeVersion: "0.9.0" }),
        "web_review_form",
      ),
    ).toEqual({ ok: false, error: "version_not_current" })
  })

  it("refuses a decision on different text", async () => {
    const { service, notice } = setup()
    expect(
      await service.recordAiProcessingDecision(
        SUBJECT,
        inputFor(notice, { noticeContentHash: "0".repeat(64) }),
        "web_review_form",
      ),
    ).toEqual({ ok: false, error: "content_hash_mismatch" })
  })

  it("refuses a draft notice unless drafts are enabled", async () => {
    const notices = [makeAiNotice({ version: "0.1.0-draft", status: "draft" })]
    const disabled = setup({ notices })
    expect(
      await disabled.service.recordAiProcessingDecision(SUBJECT, inputFor(disabled.notice), "web_review_form"),
    ).toEqual({ ok: false, error: "document_unavailable" })

    const enabled = setup({ notices, allowDraftAcceptance: true })
    expect(
      (await enabled.service.recordAiProcessingDecision(SUBJECT, inputFor(enabled.notice), "web_review_form")).ok,
    ).toBe(true)
  })

  it("refuses a notice without a registered disclosure", async () => {
    const { service, notice } = setup({ disclosures: {} })
    expect(
      await service.recordAiProcessingDecision(SUBJECT, inputFor(notice), "web_review_form"),
    ).toEqual({ ok: false, error: "document_unavailable" })
  })

  it("does not record the same decision twice", async () => {
    const { service, repository, changes, notice } = setup()
    await service.recordAiProcessingDecision(SUBJECT, inputFor(notice), "web_review_form")
    await service.recordAiProcessingDecision(SUBJECT, inputFor(notice), "web_review_form")
    expect(repository.decisions).toHaveLength(1)
    expect(changes).toHaveLength(1)
  })

  it("keeps history when the decision changes and uses the latest", async () => {
    const { service, repository, notice } = setup()
    await service.recordAiProcessingDecision(SUBJECT, inputFor(notice), "web_review_form")
    await service.recordAiProcessingDecision(
      SUBJECT,
      inputFor(notice, { decision: "declined" }),
      "web_review_form",
    )
    expect(repository.decisions.map((record) => record.decision)).toEqual(["granted", "declined"])
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "declined" },
    })
  })

  it("reports an unavailable store", async () => {
    const repository = createMemoryConsentRepository()
    repository.failing = true
    const { service, notice } = setup({ repository })
    expect(
      await service.recordAiProcessingDecision(SUBJECT, inputFor(notice), "web_review_form"),
    ).toEqual({ ok: false, error: "consent_store_unavailable" })
    expect(await service.getAiProcessingStatus(USER_ID)).toEqual({
      ok: false,
      error: "consent_store_unavailable",
    })
  })
})

describe("getAiProcessingStatus", () => {
  it("is not decided without a record", async () => {
    const { service } = setup()
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "not_decided", currentVersion: "1.0.0", decision: null },
    })
  })

  it("requires a new decision when a version requiring re-consent is current", async () => {
    const first = makeAiNotice({ version: "1.0.0" })
    const second = makeAiNotice({ version: "2.0.0", effectiveAt: "2026-03-01T00:00:00.000Z" })
    const repository = createMemoryConsentRepository([], [makeAiDecision(first)])
    const { service } = setup({ notices: [first, second], repository })
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "redecision_required", currentVersion: "2.0.0" },
    })
  })

  it("keeps a decision across a version that does not require re-consent", async () => {
    const first = makeAiNotice({ version: "1.0.0" })
    const second = makeAiNotice({
      version: "1.0.1",
      reconsent: "not_required",
      effectiveAt: "2026-03-01T00:00:00.000Z",
    })
    const repository = createMemoryConsentRepository([], [makeAiDecision(first, { decision: "declined" })])
    const { service } = setup({ notices: [first, second], repository })
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "declined" },
    })
  })

  it("flags a record whose hash does not match the registered text", async () => {
    const notice = makeAiNotice({ version: "1.0.0" })
    const repository = createMemoryConsentRepository([], [
      makeAiDecision(notice, { noticeContentHash: "f".repeat(64) }),
    ])
    const { service } = setup({ notices: [notice], repository })
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "record_mismatch" },
    })
  })

  it("reports an unavailable notice", async () => {
    const { service } = setup({ notices: [] })
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "notice_unavailable" },
    })
  })

  it("never reads another user's decisions", async () => {
    const notice = makeAiNotice({ version: "1.0.0" })
    const repository = createMemoryConsentRepository([], [makeAiDecision(notice, { userId: OTHER_USER_ID })])
    const { service } = setup({ notices: [notice], repository })
    expect(await service.getAiProcessingStatus(USER_ID)).toMatchObject({
      ok: true,
      value: { state: "not_decided" },
    })
  })
})
