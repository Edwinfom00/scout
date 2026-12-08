import type {
  AcceptanceRevocation,
  AiProcessingDecisionRecord,
  AiProcessingDisclosure,
  AiProcessingNoticeVersion,
  LegalAcceptanceRecord,
  LegalDocumentVersion,
  NewAcceptanceRevocation,
  NewAiProcessingDecision,
  NewLegalAcceptance,
} from "@/modules/consent/@types"
import type { ConsentRepository } from "@/modules/consent/server/consent-repository"
import { computeLegalDocumentHash } from "@/modules/consent/server/legal-document-render"

export const USER_ID = "00000000-0000-4000-8000-000000000001"

export const OTHER_USER_ID = "00000000-0000-4000-8000-000000000002"

export const SESSION_ID = "00000000-0000-4000-8000-0000000000aa"

type VersionOverrides = Partial<
  Pick<LegalDocumentVersion, "version" | "status" | "reconsent" | "effectiveAt">
>

export function makeVersion(overrides: VersionOverrides = {}): LegalDocumentVersion {
  const status = overrides.status ?? "published"
  const document: LegalDocumentVersion = {
    kind: "ai_delegation_agreement",
    version: overrides.version ?? "1.0.0",
    title: "Test agreement",
    status,
    language: "en",
    effectiveAt:
      overrides.effectiveAt !== undefined
        ? overrides.effectiveAt
        : status === "published"
          ? "2026-01-01T00:00:00.000Z"
          : null,
    approval: status === "published" ? { reference: "TEST-1", approvedAt: "2025-12-01" } : null,
    reconsent: overrides.reconsent ?? "required",
    contentHash: "",
    requiredAcknowledgements: ["scope", "revocation"],
    preamble: [],
    sections: [
      { id: "scope", title: "Scope", blocks: [{ kind: "paragraph", text: `Scope ${overrides.version}` }] },
      { id: "revocation", title: "Revocation", blocks: [{ kind: "paragraph", text: "Withdraw." }] },
      { id: "support", title: "Support", blocks: [{ kind: "paragraph", text: "Contact." }] },
    ],
  }
  return { ...document, contentHash: computeLegalDocumentHash(document) }
}

export const AI_DISCLOSURE: AiProcessingDisclosure = {
  providers: [{ providerKey: "deepseek", processingLocation: "CN", dataClasses: ["profile_facts"] }],
  purposes: ["profile_extraction"],
}

export function makeAiNotice(overrides: VersionOverrides = {}): AiProcessingNoticeVersion {
  const notice: AiProcessingNoticeVersion = {
    ...makeVersion(overrides),
    kind: "ai_processing_notice",
    title: "Test AI notice",
  }
  return { ...notice, contentHash: computeLegalDocumentHash(notice) }
}

export function makeAiDecision(
  notice: AiProcessingNoticeVersion,
  overrides: Partial<AiProcessingDecisionRecord> = {},
): AiProcessingDecisionRecord {
  return {
    id: `decision-${notice.version}`,
    sequence: 1,
    userId: USER_ID,
    noticeVersion: notice.version,
    noticeStatus: notice.status,
    noticeLanguage: notice.language,
    noticeContentHash: notice.contentHash,
    providersDisclosed: AI_DISCLOSURE.providers,
    purposes: AI_DISCLOSURE.purposes,
    decision: "granted",
    captureMethod: "web_review_form",
    sessionId: SESSION_ID,
    decidedAt: new Date("2026-02-01T00:00:00.000Z"),
    ...overrides,
  }
}

export function acceptInputFor(document: LegalDocumentVersion, overrides: Record<string, unknown> = {}) {
  return {
    documentKind: document.kind,
    version: document.version,
    contentHash: document.contentHash,
    acknowledgedSectionIds: [...document.requiredAcknowledgements],
    affirmed: true,
    ...overrides,
  }
}

export function makeAcceptance(
  document: LegalDocumentVersion,
  overrides: Partial<LegalAcceptanceRecord> = {},
): LegalAcceptanceRecord {
  return {
    id: `acceptance-${document.version}`,
    sequence: 1,
    userId: USER_ID,
    documentKind: document.kind,
    documentVersion: document.version,
    documentStatus: document.status,
    documentLanguage: document.language,
    contentHash: document.contentHash,
    acknowledgedSectionIds: [...document.requiredAcknowledgements],
    captureMethod: "web_review_form",
    sessionId: SESSION_ID,
    acceptedAt: new Date("2026-02-01T00:00:00.000Z"),
    revocation: null,
    ...overrides,
  }
}

export function createMemoryConsentRepository(
  initial: LegalAcceptanceRecord[] = [],
  initialDecisions: AiProcessingDecisionRecord[] = [],
): ConsentRepository & {
  records: LegalAcceptanceRecord[]
  decisions: AiProcessingDecisionRecord[]
  failing: boolean
} {
  let sequence = initial.reduce((max, record) => Math.max(max, record.sequence), 0)
  let decisionSequence = initialDecisions.reduce((max, record) => Math.max(max, record.sequence), 0)

  const repository = {
    records: [...initial],
    decisions: [...initialDecisions],
    failing: false,

    async listAiProcessingDecisions(userId: string) {
      if (repository.failing) throw new Error("store unavailable")
      return repository.decisions
        .filter((record) => record.userId === userId)
        .sort((a, b) => a.sequence - b.sequence)
    },

    async insertAiProcessingDecision(decision: NewAiProcessingDecision) {
      if (repository.failing) throw new Error("store unavailable")
      decisionSequence += 1
      const record: AiProcessingDecisionRecord = {
        ...decision,
        id: `decision-${decisionSequence}`,
        sequence: decisionSequence,
        decidedAt: new Date(),
      }
      repository.decisions.push(record)
      return record
    },

    async listAcceptances(userId: string) {
      if (repository.failing) throw new Error("store unavailable")
      return repository.records
        .filter((record) => record.userId === userId)
        .sort((a, b) => a.sequence - b.sequence)
    },

    async insertAcceptance(acceptance: NewLegalAcceptance) {
      if (repository.failing) throw new Error("store unavailable")
      sequence += 1
      const record: LegalAcceptanceRecord = {
        ...acceptance,
        id: `acceptance-${sequence}`,
        sequence,
        acceptedAt: new Date(),
        revocation: null,
      }
      repository.records.push(record)
      return record
    },

    async insertRevocation(revocation: NewAcceptanceRevocation) {
      if (repository.failing) throw new Error("store unavailable")
      const index = repository.records.findIndex(
        (record) => record.id === revocation.acceptanceId && record.userId === revocation.userId,
      )
      if (index === -1) throw new Error("foreign key violation")
      if (repository.records[index].revocation !== null) return null
      const recorded: AcceptanceRevocation = {
        id: `revocation-${revocation.acceptanceId}`,
        actor: revocation.actor,
        reason: revocation.reason,
        revokedAt: new Date(),
      }
      repository.records[index] = { ...repository.records[index], revocation: recorded }
      return recorded
    },
  }

  return repository
}
