import "server-only"
import type {
  AiProcessingConsentStatus,
  AiProcessingDisclosure,
  AiProcessingNoticeVersion,
  ConsentResult,
  LegalAcceptanceRecord,
  LegalConsentStatus,
  LegalDocumentExport,
  LegalDocumentKind,
  LegalDocumentVersion,
  PrivateInferenceDecision,
  PrivateInferenceRequest,
} from "@/modules/consent/@types"
import { toConsentSubject } from "@/modules/consent/server/auth-contract"
import { AI_PROCESSING_DISCLOSURES } from "@/modules/consent/constants/legal-documents"
import { getConsentService } from "@/modules/consent/server/consent"
import { decidePrivateInference } from "@/modules/consent/server/private-inference"
import { getCurrentSession } from "@/modules/identity/server/queries"

export function getLegalDocumentForReview(kind: LegalDocumentKind): LegalDocumentVersion | null {
  return getConsentService().currentDocument(kind)
}

export function exportLegalDocument(
  kind: LegalDocumentKind,
  version?: string,
): LegalDocumentExport | null {
  return getConsentService().exportDocument(kind, version)
}

export async function getMyConsentStatus(): Promise<ConsentResult<LegalConsentStatus[]>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getConsentService().getStatuses(toConsentSubject(session).userId)
}

export async function getMyAcceptanceHistory(): Promise<ConsentResult<LegalAcceptanceRecord[]>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getConsentService().history(toConsentSubject(session).userId)
}

export type AiProcessingNoticeForReview = {
  notice: AiProcessingNoticeVersion
  disclosure: AiProcessingDisclosure
}

export function getAiProcessingNoticeForReview(): AiProcessingNoticeForReview | null {
  const notice = getConsentService().currentAiProcessingNotice()
  const disclosure = notice ? AI_PROCESSING_DISCLOSURES[notice.version] : undefined
  return notice && disclosure ? { notice, disclosure } : null
}

export async function getMyAiProcessingStatus(): Promise<ConsentResult<AiProcessingConsentStatus>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getConsentService().getAiProcessingStatus(toConsentSubject(session).userId)
}

export async function getMyPrivateInferenceDecision(
  request: PrivateInferenceRequest,
): Promise<PrivateInferenceDecision> {
  const session = await getCurrentSession()
  if (!session) return { allowed: false, reason: "unauthenticated" }
  const status = await getConsentService().getAiProcessingStatus(toConsentSubject(session).userId)
  if (!status.ok) return { allowed: false, reason: "consent_store_unavailable" }
  return decidePrivateInference(status.value, request)
}
