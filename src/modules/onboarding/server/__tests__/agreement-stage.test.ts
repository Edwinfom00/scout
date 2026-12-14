import { describe, expect, it } from "vitest"
import type { ConsentError, LegalAcceptanceRecord, LegalConsentStatus, LegalDocumentVersion } from "@/modules/consent/@types"
import { CONSENT_ERRORS } from "@/modules/consent/constants/consent"
import { AI_DELEGATION_AGREEMENT_VERSIONS } from "@/modules/consent/constants/legal-documents"
import { AGREEMENT_STAGE_ERRORS } from "@/modules/onboarding/constants/messages"
import {
  agreementStageStateOf,
  agreementWordCount,
  CONSENT_TO_AGREEMENT_ERRORS,
  toAgreementStageOverview,
} from "@/modules/onboarding/server/agreement-stage"

const AGREEMENT = AI_DELEGATION_AGREEMENT_VERSIONS[0]
const acceptedAt = new Date("2026-12-14T09:00:00Z")

const toDocument = (document: LegalDocumentVersion) => ({
  title: document.title,
  version: document.version,
  contentHash: document.contentHash,
  isDraft: document.status === "draft",
  language: document.language,
  preamble: document.preamble,
  sections: document.sections,
  requiredAcknowledgements: document.requiredAcknowledgements,
})

function acceptance(overrides: Partial<LegalAcceptanceRecord> = {}): LegalAcceptanceRecord {
  return {
    id: "acceptance_1",
    sequence: 1,
    userId: "user_1",
    documentKind: "ai_delegation_agreement",
    documentVersion: AGREEMENT.version,
    documentStatus: "draft",
    documentLanguage: "en",
    contentHash: AGREEMENT.contentHash,
    acknowledgedSectionIds: [...AGREEMENT.requiredAcknowledgements],
    captureMethod: "web_review_form",
    sessionId: "session_1",
    acceptedAt,
    revocation: null,
    ...overrides,
  }
}

function status(state: LegalConsentStatus["state"], record: LegalAcceptanceRecord | null = null): LegalConsentStatus {
  return {
    documentKind: "ai_delegation_agreement",
    state,
    currentVersion: AGREEMENT.version,
    currentContentHash: AGREEMENT.contentHash,
    acceptance: record,
  }
}

describe("agreementStageStateOf", () => {
  it("is unavailable whenever no agreement version is offered, whatever the record says", () => {
    expect(agreementStageStateOf(status("accepted", acceptance()), null)).toBe("unavailable")
    expect(agreementStageStateOf(undefined, null)).toBe("unavailable")
  })

  it("is not accepted without a status for an offered agreement", () => {
    expect(agreementStageStateOf(undefined, AGREEMENT)).toBe("not_accepted")
  })

  it.each([
    ["accepted", "accepted"],
    ["reconsent_required", "reconsent_required"],
    ["withdrawn", "not_accepted"],
    ["record_mismatch", "not_accepted"],
  ] as const)("maps a %s record to %s", (state, expected) => {
    expect(agreementStageStateOf(status(state, acceptance()), AGREEMENT)).toBe(expected)
  })
})

describe("toAgreementStageOverview", () => {
  it("returns the offered document and the acceptance receipt once accepted", () => {
    const overview = toAgreementStageOverview(status("accepted", acceptance()), AGREEMENT, toDocument)
    expect(overview.state).toBe("accepted")
    expect(overview.document?.contentHash).toBe(AGREEMENT.contentHash)
    expect(overview.acceptance).toEqual({
      version: AGREEMENT.version,
      contentHash: AGREEMENT.contentHash,
      isDraft: true,
      acknowledgedSectionIds: AGREEMENT.requiredAcknowledgements,
      acceptedAt,
    })
  })

  it("shows no receipt for an acceptance that needs re-consent or was withdrawn", () => {
    expect(toAgreementStageOverview(status("reconsent_required", acceptance()), AGREEMENT, toDocument).acceptance).toBeNull()
    const revoked = acceptance({
      revocation: { id: "revocation_1", actor: "user", reason: "user_withdrawn", revokedAt: acceptedAt },
    })
    expect(toAgreementStageOverview(status("accepted", revoked), AGREEMENT, toDocument).acceptance).toBeNull()
  })

  it("offers no document and no words when the agreement is unavailable", () => {
    expect(toAgreementStageOverview(undefined, null, toDocument)).toEqual({
      state: "unavailable",
      document: null,
      acceptance: null,
      wordCount: 0,
    })
  })
})

describe("agreementWordCount", () => {
  it("counts the substantive words of the registered draft", () => {
    expect(agreementWordCount(AGREEMENT)).toBeGreaterThan(6000)
  })

  it("counts paragraphs, lists, and tables", () => {
    expect(
      agreementWordCount({
        sections: [
          {
            id: "one",
            title: "Two words",
            blocks: [
              { kind: "paragraph", text: "**Bold** text here." },
              { kind: "list", items: ["one item", "another"] },
              { kind: "table", header: ["Head"], rows: [["cell value"]] },
            ],
          },
        ],
      }),
    ).toBe(11)
  })
})

describe("CONSENT_TO_AGREEMENT_ERRORS", () => {
  it("maps every consent error to a stage error", () => {
    for (const error of CONSENT_ERRORS) {
      expect(AGREEMENT_STAGE_ERRORS).toContain(CONSENT_TO_AGREEMENT_ERRORS[error as ConsentError])
    }
  })

  it("tells the user to reload when the version or fingerprint changed", () => {
    expect(CONSENT_TO_AGREEMENT_ERRORS.version_not_current).toBe("agreement_changed")
    expect(CONSENT_TO_AGREEMENT_ERRORS.content_hash_mismatch).toBe("agreement_changed")
    expect(CONSENT_TO_AGREEMENT_ERRORS.acknowledgements_incomplete).toBe("acknowledgements_incomplete")
  })
})
