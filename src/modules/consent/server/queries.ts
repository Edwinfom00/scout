import "server-only"
import type {
  ConsentResult,
  LegalAcceptanceRecord,
  LegalConsentStatus,
  LegalDocumentExport,
  LegalDocumentKind,
  LegalDocumentVersion,
} from "@/modules/consent/@types"
import { toConsentSubject } from "@/modules/consent/server/auth-contract"
import { getConsentService } from "@/modules/consent/server/consent"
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
