import "server-only"
import type {
  AiProcessingConsentStatus,
  AiProcessingDecisionRecord,
  AiProcessingNoticeVersion,
  AnyLegalDocumentVersion,
  ConsentDenial,
  ConsentGateDecision,
  ConsentOperation,
  LegalAcceptanceRecord,
  LegalConsentState,
  LegalConsentStatus,
  LegalDocumentKind,
  LegalDocumentVersion,
} from "@/modules/consent/@types"

export type DocumentSelectionPolicy = {
  now: Date
  allowDraftAcceptance: boolean
}

function isEffective(version: AnyLegalDocumentVersion, now: Date) {
  return (
    version.status === "published" &&
    version.effectiveAt !== null &&
    new Date(version.effectiveAt).getTime() <= now.getTime()
  )
}

export function selectCurrentVersion<V extends AnyLegalDocumentVersion>(
  versions: readonly V[],
  { now, allowDraftAcceptance }: DocumentSelectionPolicy,
): V | null {
  const effective = versions.filter((version) => isEffective(version, now))
  if (effective.length > 0) return effective[effective.length - 1]
  if (!allowDraftAcceptance) return null
  const drafts = versions.filter((version) => version.status === "draft")
  return drafts[drafts.length - 1] ?? null
}

export function satisfyingVersions(
  versions: readonly AnyLegalDocumentVersion[],
  current: AnyLegalDocumentVersion,
): ReadonlySet<string> {
  const accepted = new Set<string>()
  const start = versions.findIndex((version) => version.version === current.version)

  for (let index = start; index >= 0; index -= 1) {
    const version = versions[index]
    if (version.status !== current.status) break
    accepted.add(version.version)
    if (version.reconsent === "required") break
  }

  return accepted
}

function latestAcceptance(acceptances: readonly LegalAcceptanceRecord[]) {
  return acceptances.reduce<LegalAcceptanceRecord | null>(
    (latest, acceptance) =>
      latest === null || acceptance.sequence > latest.sequence ? acceptance : latest,
    null,
  )
}

function resolveState(
  versions: readonly LegalDocumentVersion[],
  current: LegalDocumentVersion | null,
  acceptance: LegalAcceptanceRecord | null,
): LegalConsentState {
  if (current === null) return "document_unavailable"
  if (acceptance === null) return "not_accepted"
  if (acceptance.revocation !== null) return "withdrawn"

  const registered = versions.find((version) => version.version === acceptance.documentVersion)
  if (registered === undefined || registered.contentHash !== acceptance.contentHash) {
    return "record_mismatch"
  }

  return satisfyingVersions(versions, current).has(acceptance.documentVersion)
    ? "accepted"
    : "reconsent_required"
}

export function evaluateDocumentConsent(
  kind: LegalDocumentKind,
  versions: readonly LegalDocumentVersion[],
  acceptances: readonly LegalAcceptanceRecord[],
  policy: DocumentSelectionPolicy,
): LegalConsentStatus {
  const current = selectCurrentVersion(versions, policy)
  const acceptance = latestAcceptance(
    acceptances.filter((record) => record.documentKind === kind),
  )

  return {
    documentKind: kind,
    state: resolveState(versions, current, acceptance),
    currentVersion: current?.version ?? null,
    currentContentHash: current?.contentHash ?? null,
    acceptance,
  }
}

function latestDecision(decisions: readonly AiProcessingDecisionRecord[]) {
  return decisions.reduce<AiProcessingDecisionRecord | null>(
    (latest, decision) =>
      latest === null || decision.sequence > latest.sequence ? decision : latest,
    null,
  )
}

function resolveAiProcessingState(
  versions: readonly AiProcessingNoticeVersion[],
  current: AiProcessingNoticeVersion | null,
  decision: AiProcessingDecisionRecord | null,
): AiProcessingConsentStatus["state"] {
  if (current === null) return "notice_unavailable"
  if (decision === null) return "not_decided"

  const registered = versions.find((version) => version.version === decision.noticeVersion)
  if (registered === undefined || registered.contentHash !== decision.noticeContentHash) {
    return "record_mismatch"
  }

  if (!satisfyingVersions(versions, current).has(decision.noticeVersion)) {
    return "redecision_required"
  }

  return decision.decision
}

export function evaluateAiProcessingConsent(
  versions: readonly AiProcessingNoticeVersion[],
  decisions: readonly AiProcessingDecisionRecord[],
  policy: DocumentSelectionPolicy,
): AiProcessingConsentStatus {
  const current = selectCurrentVersion(versions, policy)
  const decision = latestDecision(decisions)

  return {
    state: resolveAiProcessingState(versions, current, decision),
    currentVersion: current?.version ?? null,
    currentContentHash: current?.contentHash ?? null,
    decision,
  }
}

export function decideConsentGate(
  operation: ConsentOperation,
  requiredKinds: readonly LegalDocumentKind[],
  statuses: readonly LegalConsentStatus[],
): ConsentGateDecision {
  const denials: ConsentDenial[] = []
  const evidence = []

  for (const kind of requiredKinds) {
    const status = statuses.find((candidate) => candidate.documentKind === kind)

    if (status === undefined) {
      denials.push({ documentKind: kind, reason: "not_accepted" })
      continue
    }

    if (status.state !== "accepted" || status.acceptance === null) {
      denials.push({
        documentKind: kind,
        reason: status.state === "accepted" ? "not_accepted" : status.state,
      })
      continue
    }

    evidence.push({
      documentKind: kind,
      documentVersion: status.acceptance.documentVersion,
      contentHash: status.acceptance.contentHash,
      acceptanceId: status.acceptance.id,
    })
  }

  if (requiredKinds.length === 0 || denials.length > 0) {
    return {
      operation,
      outcome: "denied",
      denials: denials.length > 0 ? denials : [{ documentKind: null, reason: "document_unavailable" }],
    }
  }

  return { operation, outcome: "satisfied", evidence }
}

export function denyForUnavailableStore(operation: ConsentOperation): ConsentGateDecision {
  return {
    operation,
    outcome: "denied",
    denials: [{ documentKind: null, reason: "consent_store_unavailable" }],
  }
}
