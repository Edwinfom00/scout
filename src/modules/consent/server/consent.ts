import "server-only"
import { getDb } from "@/db"
import { getConsentEnv } from "@/lib/server-env"
import { LEGAL_DOCUMENT_REGISTRY } from "@/modules/consent/constants/legal-documents"
import { logConsentChange, logConsentChangeFailure } from "@/modules/consent/server/consent-events"
import { createDrizzleConsentRepository } from "@/modules/consent/server/consent-repository"
import { createConsentService, type ConsentService } from "@/modules/consent/server/consent-service"

let service: ConsentService | undefined

export function getConsentService(): ConsentService {
  service ??= createConsentService({
    repository: createDrizzleConsentRepository(getDb()),
    registry: LEGAL_DOCUMENT_REGISTRY,
    allowDraftAcceptance: getConsentEnv().CONSENT_DRAFT_ACCEPTANCE === "enabled",
    onChange: logConsentChange,
    onChangeFailure: logConsentChangeFailure,
  })
  return service
}
