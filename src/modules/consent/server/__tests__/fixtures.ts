import type {
  AcceptanceRevocation,
  LegalAcceptanceRecord,
  LegalDocumentVersion,
  NewAcceptanceRevocation,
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
): ConsentRepository & { records: LegalAcceptanceRecord[]; failing: boolean } {
  let sequence = initial.reduce((max, record) => Math.max(max, record.sequence), 0)

  const repository = {
    records: [...initial],
    failing: false,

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
