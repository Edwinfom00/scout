import "server-only"
import { getDb } from "@/db"
import { getConsentEnv } from "@/lib/server-env"
import {
  AI_PROCESSING_DISCLOSURES,
  AI_PROCESSING_NOTICE_VERSIONS,
  LEGAL_DOCUMENT_REGISTRY,
} from "@/modules/consent/constants/legal-documents"
import { logConsentChange, logConsentChangeFailure } from "@/modules/consent/server/consent-events"
import { createDrizzleConsentRepository } from "@/modules/consent/server/consent-repository"
import { createConsentService, type ConsentService } from "@/modules/consent/server/consent-service"

let service: ConsentService | undefined

export function getConsentService(): ConsentService {
  service ??= createConsentService({
    repository: createDrizzleConsentRepository(getDb()),
    registry: LEGAL_DOCUMENT_REGISTRY,
    aiProcessingNotices: AI_PROCESSING_NOTICE_VERSIONS,
    aiProcessingDisclosures: AI_PROCESSING_DISCLOSURES,
    allowDraftAcceptance: getConsentEnv().CONSENT_DRAFT_ACCEPTANCE === "enabled",
    onChange: logConsentChange,
    onChangeFailure: logConsentChangeFailure,
  })
  return service
}
