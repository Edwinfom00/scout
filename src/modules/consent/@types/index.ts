import type {
  ACCEPTANCE_CAPTURE_METHODS,
  CONSENT_DENIAL_REASONS,
  CONSENT_ERRORS,
  CONSENT_OPERATIONS,
  LEGAL_CONSENT_STATES,
  LEGAL_DOCUMENT_KINDS,
  LEGAL_DOCUMENT_LANGUAGES,
  LEGAL_DOCUMENT_STATUSES,
  RECONSENT_REQUIREMENTS,
  REVOCATION_ACTORS,
  REVOCATION_REASONS,
} from "@/modules/consent/constants/consent"

type Member<T extends readonly unknown[]> = T[number]

export type LegalDocumentKind = Member<typeof LEGAL_DOCUMENT_KINDS>

export type LegalDocumentStatus = Member<typeof LEGAL_DOCUMENT_STATUSES>

export type ReconsentRequirement = Member<typeof RECONSENT_REQUIREMENTS>

export type LegalDocumentLanguage = Member<typeof LEGAL_DOCUMENT_LANGUAGES>

export type AcceptanceCaptureMethod = Member<typeof ACCEPTANCE_CAPTURE_METHODS>

export type RevocationActor = Member<typeof REVOCATION_ACTORS>

export type RevocationReason = Member<typeof REVOCATION_REASONS>

export type ConsentOperation = Member<typeof CONSENT_OPERATIONS>

export type LegalConsentState = Member<typeof LEGAL_CONSENT_STATES>

export type ConsentDenialReason = Member<typeof CONSENT_DENIAL_REASONS>

export type ConsentError = Member<typeof CONSENT_ERRORS>

export type LegalDocumentBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: readonly string[] }
  | { kind: "table"; header: readonly string[]; rows: readonly (readonly string[])[] }

export type LegalDocumentSection = {
  id: string
  title: string
  blocks: readonly LegalDocumentBlock[]
}

export type LegalDocumentApproval = {
  reference: string
  approvedAt: string
}

export type LegalDocumentVersion = {
  kind: LegalDocumentKind
  version: string
  title: string
  status: LegalDocumentStatus
  language: LegalDocumentLanguage
  effectiveAt: string | null
  approval: LegalDocumentApproval | null
  reconsent: ReconsentRequirement
  contentHash: string
  requiredAcknowledgements: readonly string[]
  preamble: readonly LegalDocumentBlock[]
  sections: readonly LegalDocumentSection[]
}

export type ConsentSubject = {
  userId: string
  sessionId: string | null
}

export type AcceptanceRevocation = {
  id: string
  actor: RevocationActor
  reason: RevocationReason
  revokedAt: Date
}

export type LegalAcceptanceRecord = {
  id: string
  sequence: number
  userId: string
  documentKind: LegalDocumentKind
  documentVersion: string
  documentStatus: LegalDocumentStatus
  documentLanguage: LegalDocumentLanguage
  contentHash: string
  acknowledgedSectionIds: readonly string[]
  captureMethod: AcceptanceCaptureMethod
  sessionId: string | null
  acceptedAt: Date
  revocation: AcceptanceRevocation | null
}

export type NewLegalAcceptance = Omit<
  LegalAcceptanceRecord,
  "id" | "sequence" | "acceptedAt" | "revocation"
>

export type NewAcceptanceRevocation = {
  acceptanceId: string
  userId: string
  actor: RevocationActor
  reason: RevocationReason
}

export type LegalConsentStatus = {
  documentKind: LegalDocumentKind
  state: LegalConsentState
  currentVersion: string | null
  currentContentHash: string | null
  acceptance: LegalAcceptanceRecord | null
}

export type ConsentEvidence = {
  documentKind: LegalDocumentKind
  documentVersion: string
  contentHash: string
  acceptanceId: string
}

export type ConsentDenial = {
  documentKind: LegalDocumentKind | null
  reason: ConsentDenialReason
}

export type ConsentGateDecision =
  | { outcome: "satisfied"; operation: ConsentOperation; evidence: readonly ConsentEvidence[] }
  | { outcome: "denied"; operation: ConsentOperation; denials: readonly ConsentDenial[] }

export type ConsentResult<T> = { ok: true; value: T } | { ok: false; error: ConsentError }

export type ConsentChange =
  | {
      type: "consent.legal.accepted"
      userId: string
      documentKind: LegalDocumentKind
      documentVersion: string
      acceptanceId: string
    }
  | {
      type: "consent.legal.withdrawn"
      userId: string
      documentKind: LegalDocumentKind
      documentVersion: string
      acceptanceId: string
      actor: RevocationActor
    }

export type ConsentChangeSink = (change: ConsentChange) => void | Promise<void>

export type LegalDocumentExport = {
  kind: LegalDocumentKind
  version: string
  contentHash: string
  fileName: string
  markdown: string
}
