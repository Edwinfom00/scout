import "server-only"
import type {
  AcceptanceCaptureMethod,
  AiProcessingConsentStatus,
  AiProcessingDecisionRecord,
  AiProcessingDisclosure,
  AiProcessingNoticeVersion,
  ConsentChange,
  ConsentChangeSink,
  ConsentGateDecision,
  ConsentOperation,
  ConsentResult,
  ConsentSubject,
  LegalAcceptanceRecord,
  LegalConsentStatus,
  LegalDocumentExport,
  LegalDocumentKind,
  LegalDocumentVersion,
  RevocationActor,
  RevocationReason,
} from "@/modules/consent/@types"
import {
  LEGAL_DOCUMENT_KINDS,
  OPERATION_REQUIREMENTS,
} from "@/modules/consent/constants/consent"
import {
  decideConsentGate,
  denyForUnavailableStore,
  evaluateAiProcessingConsent,
  evaluateDocumentConsent,
  selectCurrentVersion,
} from "@/modules/consent/server/consent-evaluation"
import type { ConsentRepository } from "@/modules/consent/server/consent-repository"
import {
  legalDocumentFileName,
  renderLegalDocumentMarkdown,
} from "@/modules/consent/server/legal-document-render"
import {
  acceptLegalDocumentSchema,
  revokeLegalAcceptanceSchema,
} from "@/modules/consent/validators/acceptance"
import { recordAiProcessingDecisionSchema } from "@/modules/consent/validators/ai-processing"

export type LegalDocumentRegistry = Record<LegalDocumentKind, readonly LegalDocumentVersion[]>

export type ConsentServiceOptions = {
  repository: ConsentRepository
  registry: LegalDocumentRegistry
  aiProcessingNotices: readonly AiProcessingNoticeVersion[]
  aiProcessingDisclosures: Readonly<Record<string, AiProcessingDisclosure>>
  allowDraftAcceptance: boolean
  clock?: () => Date
  onChange?: ConsentChangeSink
  onChangeFailure?: (change: ConsentChange, error: unknown) => void
}

export type RevocationRequest = {
  actor: RevocationActor
  reason: RevocationReason
}

const USER_REVOCATION: RevocationRequest = { actor: "user", reason: "user_withdrawn" }

export function createConsentService({
  repository,
  registry,
  aiProcessingNotices,
  aiProcessingDisclosures,
  allowDraftAcceptance,
  clock = () => new Date(),
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: ConsentServiceOptions) {
  const policy = () => ({ now: clock(), allowDraftAcceptance })

  const currentDocument = (kind: LegalDocumentKind) =>
    selectCurrentVersion(registry[kind], policy())

  async function loadAcceptances(userId: string): Promise<LegalAcceptanceRecord[] | null> {
    try {
      return await repository.listAcceptances(userId)
    } catch {
      return null
    }
  }

  function statusesFrom(
    acceptances: readonly LegalAcceptanceRecord[],
    kinds: readonly LegalDocumentKind[],
  ): LegalConsentStatus[] {
    const selection = policy()
    return kinds.map((kind) =>
      evaluateDocumentConsent(kind, registry[kind], acceptances, selection),
    )
  }

  async function publish(change: ConsentChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function getStatuses(
    userId: string,
    kinds: readonly LegalDocumentKind[] = LEGAL_DOCUMENT_KINDS,
  ): Promise<ConsentResult<LegalConsentStatus[]>> {
    const acceptances = await loadAcceptances(userId)
    if (acceptances === null) return { ok: false, error: "consent_store_unavailable" }
    return { ok: true, value: statusesFrom(acceptances, kinds) }
  }

  async function evaluate(userId: string, operation: ConsentOperation): Promise<ConsentGateDecision> {
    const requiredKinds = OPERATION_REQUIREMENTS[operation]
    const acceptances = await loadAcceptances(userId)
    if (acceptances === null) return denyForUnavailableStore(operation)
    return decideConsentGate(operation, requiredKinds, statusesFrom(acceptances, requiredKinds))
  }

  async function accept(
    subject: ConsentSubject,
    input: unknown,
    captureMethod: AcceptanceCaptureMethod,
  ): Promise<ConsentResult<LegalAcceptanceRecord>> {
    const parsed = acceptLegalDocumentSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }

    const request = parsed.data
    const document = currentDocument(request.documentKind)
    if (document === null) return { ok: false, error: "document_unavailable" }
    if (request.version !== document.version) return { ok: false, error: "version_not_current" }
    if (request.contentHash !== document.contentHash) {
      return { ok: false, error: "content_hash_mismatch" }
    }

    const sectionIds = new Set(document.sections.map((section) => section.id))
    if (request.acknowledgedSectionIds.some((id) => !sectionIds.has(id))) {
      return { ok: false, error: "invalid_input" }
    }

    const acknowledged = new Set(request.acknowledgedSectionIds)
    if (document.requiredAcknowledgements.some((id) => !acknowledged.has(id))) {
      return { ok: false, error: "acknowledgements_incomplete" }
    }

    const acceptances = await loadAcceptances(subject.userId)
    if (acceptances === null) return { ok: false, error: "consent_store_unavailable" }

    const [status] = statusesFrom(acceptances, [request.documentKind])
    if (
      status.state === "accepted" &&
      status.acceptance !== null &&
      status.acceptance.documentVersion === document.version
    ) {
      return { ok: true, value: status.acceptance }
    }

    let recorded: LegalAcceptanceRecord
    try {
      recorded = await repository.insertAcceptance({
        userId: subject.userId,
        documentKind: request.documentKind,
        documentVersion: document.version,
        documentStatus: document.status,
        documentLanguage: document.language,
        contentHash: document.contentHash,
        acknowledgedSectionIds: request.acknowledgedSectionIds,
        captureMethod,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "consent_store_unavailable" }
    }

    await publish({
      type: "consent.legal.accepted",
      userId: subject.userId,
      documentKind: recorded.documentKind,
      documentVersion: recorded.documentVersion,
      acceptanceId: recorded.id,
    })

    return { ok: true, value: recorded }
  }

  async function revoke(
    userId: string,
    input: unknown,
    request: RevocationRequest = USER_REVOCATION,
  ): Promise<ConsentResult<LegalAcceptanceRecord>> {
    const parsed = revokeLegalAcceptanceSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }

    const acceptances = await loadAcceptances(userId)
    if (acceptances === null) return { ok: false, error: "consent_store_unavailable" }

    const [status] = statusesFrom(acceptances, [parsed.data.documentKind])
    const target = status.acceptance
    if (target === null || target.revocation !== null) {
      return { ok: false, error: "nothing_to_revoke" }
    }

    let revocation
    try {
      revocation = await repository.insertRevocation({
        acceptanceId: target.id,
        userId,
        actor: request.actor,
        reason: request.reason,
      })
    } catch {
      return { ok: false, error: "consent_store_unavailable" }
    }

    if (revocation === null) return { ok: false, error: "nothing_to_revoke" }

    await publish({
      type: "consent.legal.withdrawn",
      userId,
      documentKind: target.documentKind,
      documentVersion: target.documentVersion,
      acceptanceId: target.id,
      actor: request.actor,
    })

    return { ok: true, value: { ...target, revocation } }
  }

  async function history(userId: string): Promise<ConsentResult<LegalAcceptanceRecord[]>> {
    const acceptances = await loadAcceptances(userId)
    if (acceptances === null) return { ok: false, error: "consent_store_unavailable" }
    return { ok: true, value: [...acceptances].sort((a, b) => b.sequence - a.sequence) }
  }

  function exportDocument(kind: LegalDocumentKind, version?: string): LegalDocumentExport | null {
    const document =
      version === undefined
        ? currentDocument(kind)
        : registry[kind].find((candidate) => candidate.version === version) ?? null
    if (document === null) return null

    return {
      kind,
      version: document.version,
      contentHash: document.contentHash,
      fileName: legalDocumentFileName(document),
      markdown: renderLegalDocumentMarkdown(document),
    }
  }

  const currentAiProcessingNotice = () => selectCurrentVersion(aiProcessingNotices, policy())

  async function loadAiProcessingDecisions(
    userId: string,
  ): Promise<AiProcessingDecisionRecord[] | null> {
    try {
      return await repository.listAiProcessingDecisions(userId)
    } catch {
      return null
    }
  }

  async function getAiProcessingStatus(
    userId: string,
  ): Promise<ConsentResult<AiProcessingConsentStatus>> {
    const decisions = await loadAiProcessingDecisions(userId)
    if (decisions === null) return { ok: false, error: "consent_store_unavailable" }
    return { ok: true, value: evaluateAiProcessingConsent(aiProcessingNotices, decisions, policy()) }
  }

  async function recordAiProcessingDecision(
    subject: ConsentSubject,
    input: unknown,
    captureMethod: AcceptanceCaptureMethod,
  ): Promise<ConsentResult<AiProcessingDecisionRecord>> {
    const parsed = recordAiProcessingDecisionSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: "invalid_input" }

    const request = parsed.data
    const notice = currentAiProcessingNotice()
    const disclosure = notice ? aiProcessingDisclosures[notice.version] : undefined
    if (notice === null || disclosure === undefined) {
      return { ok: false, error: "document_unavailable" }
    }
    if (request.noticeVersion !== notice.version) return { ok: false, error: "version_not_current" }
    if (request.noticeContentHash !== notice.contentHash) {
      return { ok: false, error: "content_hash_mismatch" }
    }

    const decisions = await loadAiProcessingDecisions(subject.userId)
    if (decisions === null) return { ok: false, error: "consent_store_unavailable" }

    const status = evaluateAiProcessingConsent(aiProcessingNotices, decisions, policy())
    if (
      status.decision !== null &&
      status.state === request.decision &&
      status.decision.noticeVersion === notice.version
    ) {
      return { ok: true, value: status.decision }
    }

    let recorded: AiProcessingDecisionRecord
    try {
      recorded = await repository.insertAiProcessingDecision({
        userId: subject.userId,
        noticeVersion: notice.version,
        noticeStatus: notice.status,
        noticeLanguage: notice.language,
        noticeContentHash: notice.contentHash,
        providersDisclosed: disclosure.providers,
        purposes: disclosure.purposes,
        decision: request.decision,
        captureMethod,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "consent_store_unavailable" }
    }

    await publish({
      type: "consent.ai_processing.decided",
      userId: subject.userId,
      noticeVersion: recorded.noticeVersion,
      decision: recorded.decision,
      decisionId: recorded.id,
    })

    return { ok: true, value: recorded }
  }

  return {
    getStatuses,
    evaluate,
    accept,
    revoke,
    history,
    currentDocument,
    exportDocument,
    currentAiProcessingNotice,
    getAiProcessingStatus,
    recordAiProcessingDecision,
  }
}

export type ConsentService = ReturnType<typeof createConsentService>
