import { describe, expect, it } from "vitest"
import {
  decideConsentGate,
  denyForUnavailableStore,
  evaluateDocumentConsent,
  satisfyingVersions,
  selectCurrentVersion,
} from "@/modules/consent/server/consent-evaluation"
import { makeAcceptance, makeVersion } from "./fixtures"

const NOW = new Date("2026-06-01T00:00:00.000Z")
const STRICT = { now: NOW, allowDraftAcceptance: false }
const DRAFTS_ALLOWED = { now: NOW, allowDraftAcceptance: true }

describe("selectCurrentVersion", () => {
  it("returns the latest effective published version", () => {
    const v1 = makeVersion({ version: "1.0.0" })
    const v2 = makeVersion({ version: "2.0.0", effectiveAt: "2026-05-01T00:00:00.000Z" })
    expect(selectCurrentVersion([v1, v2], STRICT)).toBe(v2)
  })

  it("ignores published versions that are not yet effective", () => {
    const v1 = makeVersion({ version: "1.0.0" })
    const future = makeVersion({ version: "2.0.0", effectiveAt: "2026-07-01T00:00:00.000Z" })
    expect(selectCurrentVersion([v1, future], STRICT)).toBe(v1)
  })

  it("never offers a draft unless draft acceptance is enabled", () => {
    const draft = makeVersion({ version: "0.1.0-draft", status: "draft" })
    expect(selectCurrentVersion([draft], STRICT)).toBeNull()
    expect(selectCurrentVersion([draft], DRAFTS_ALLOWED)).toBe(draft)
  })

  it("prefers an effective published version over a draft", () => {
    const draft = makeVersion({ version: "0.1.0-draft", status: "draft" })
    const published = makeVersion({ version: "1.0.0" })
    expect(selectCurrentVersion([draft, published], DRAFTS_ALLOWED)).toBe(published)
  })
})

describe("satisfyingVersions", () => {
  it("accepts earlier versions back to the last version that required re-consent", () => {
    const v1 = makeVersion({ version: "1.0.0" })
    const v11 = makeVersion({ version: "1.1.0", reconsent: "not_required" })
    const v12 = makeVersion({ version: "1.2.0", reconsent: "not_required" })
    expect([...satisfyingVersions([v1, v11, v12], v12)]).toEqual(["1.2.0", "1.1.0", "1.0.0"])
  })

  it("stops at a material version", () => {
    const v1 = makeVersion({ version: "1.0.0" })
    const v2 = makeVersion({ version: "2.0.0", reconsent: "required" })
    expect([...satisfyingVersions([v1, v2], v2)]).toEqual(["2.0.0"])
  })

  it("never lets a draft acceptance satisfy a published version", () => {
    const draft = makeVersion({ version: "0.1.0-draft", status: "draft" })
    const published = makeVersion({ version: "1.0.0", reconsent: "not_required" })
    expect([...satisfyingVersions([draft, published], published)]).toEqual(["1.0.0"])
  })
})

describe("evaluateDocumentConsent", () => {
  const v1 = makeVersion({ version: "1.0.0" })

  it("reports not_accepted without any acceptance", () => {
    expect(evaluateDocumentConsent(v1.kind, [v1], [], STRICT).state).toBe("not_accepted")
  })

  it("reports accepted for the current version", () => {
    const status = evaluateDocumentConsent(v1.kind, [v1], [makeAcceptance(v1)], STRICT)
    expect(status.state).toBe("accepted")
    expect(status.currentVersion).toBe("1.0.0")
  })

  it("reports withdrawn when the latest acceptance is revoked", () => {
    const revoked = makeAcceptance(v1, {
      revocation: { id: "r", actor: "user", reason: "user_withdrawn", revokedAt: NOW },
    })
    expect(evaluateDocumentConsent(v1.kind, [v1], [revoked], STRICT).state).toBe("withdrawn")
  })

  it("uses the latest acceptance by sequence", () => {
    const revokedLater = makeAcceptance(v1, {
      id: "later",
      sequence: 2,
      revocation: { id: "r", actor: "user", reason: "user_withdrawn", revokedAt: NOW },
    })
    const earlier = makeAcceptance(v1, { id: "earlier", sequence: 1 })
    expect(evaluateDocumentConsent(v1.kind, [v1], [revokedLater, earlier], STRICT).state).toBe(
      "withdrawn",
    )
  })

  it("requires re-consent after a material version becomes effective", () => {
    const v2 = makeVersion({ version: "2.0.0", effectiveAt: "2026-05-01T00:00:00.000Z" })
    expect(evaluateDocumentConsent(v1.kind, [v1, v2], [makeAcceptance(v1)], STRICT).state).toBe(
      "reconsent_required",
    )
  })

  it("keeps an acceptance valid across a non-material version", () => {
    const v11 = makeVersion({
      version: "1.1.0",
      reconsent: "not_required",
      effectiveAt: "2026-05-01T00:00:00.000Z",
    })
    expect(evaluateDocumentConsent(v1.kind, [v1, v11], [makeAcceptance(v1)], STRICT).state).toBe(
      "accepted",
    )
  })

  it("flags a record whose hash differs from the registered version", () => {
    const tampered = makeAcceptance(v1, { contentHash: "f".repeat(64) })
    expect(evaluateDocumentConsent(v1.kind, [v1], [tampered], STRICT).state).toBe("record_mismatch")
  })

  it("flags a record for an unregistered version", () => {
    const unknown = makeAcceptance(v1, { documentVersion: "9.9.9" })
    expect(evaluateDocumentConsent(v1.kind, [v1], [unknown], STRICT).state).toBe("record_mismatch")
  })

  it("reports document_unavailable when only a draft exists in strict mode", () => {
    const draft = makeVersion({ version: "0.1.0-draft", status: "draft" })
    expect(evaluateDocumentConsent(draft.kind, [draft], [makeAcceptance(draft)], STRICT).state).toBe(
      "document_unavailable",
    )
  })
})

describe("decideConsentGate", () => {
  const v1 = makeVersion({ version: "1.0.0" })

  it("is satisfied with evidence pinning the accepted version", () => {
    const acceptance = makeAcceptance(v1)
    const status = evaluateDocumentConsent(v1.kind, [v1], [acceptance], STRICT)
    expect(decideConsentGate("platform_access", [v1.kind], [status])).toEqual({
      operation: "platform_access",
      outcome: "satisfied",
      evidence: [
        {
          documentKind: v1.kind,
          documentVersion: "1.0.0",
          contentHash: v1.contentHash,
          acceptanceId: acceptance.id,
        },
      ],
    })
  })

  it.each(["platform_access", "external_connection", "agent_activation"] as const)(
    "denies %s with the state as reason",
    (operation) => {
      const status = evaluateDocumentConsent(v1.kind, [v1], [], STRICT)
      expect(decideConsentGate(operation, [v1.kind], [status])).toEqual({
        operation,
        outcome: "denied",
        denials: [{ documentKind: v1.kind, reason: "not_accepted" }],
      })
    },
  )

  it("denies when a required status is missing", () => {
    expect(decideConsentGate("agent_activation", [v1.kind], []).outcome).toBe("denied")
  })

  it("denies when an operation has no configured requirement", () => {
    expect(decideConsentGate("agent_activation", [], [])).toEqual({
      operation: "agent_activation",
      outcome: "denied",
      denials: [{ documentKind: null, reason: "document_unavailable" }],
    })
  })

  it("denies with a stable reason when the store is unavailable", () => {
    expect(denyForUnavailableStore("external_connection")).toEqual({
      operation: "external_connection",
      outcome: "denied",
      denials: [{ documentKind: null, reason: "consent_store_unavailable" }],
    })
  })
})
