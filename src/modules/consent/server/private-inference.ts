import "server-only"
import type {
  AiProcessingConsentStatus,
  PrivateInferenceDecision,
  PrivateInferenceRequest,
} from "@/modules/consent/@types"

export function decidePrivateInference(
  status: AiProcessingConsentStatus,
  request: PrivateInferenceRequest,
): PrivateInferenceDecision {
  const decision = status.decision
  if (status.state !== "granted" || decision === null) {
    return { allowed: false, reason: "ai_consent_not_granted" }
  }
  if (!decision.purposes.includes(request.purpose)) {
    return { allowed: false, reason: "purpose_not_disclosed" }
  }
  const provider = decision.providersDisclosed.find((candidate) => candidate.providerKey === request.providerKey)
  if (provider === undefined || !request.dataClasses.every((dataClass) => provider.dataClasses.includes(dataClass))) {
    return { allowed: false, reason: "provider_not_disclosed" }
  }
  return { allowed: true, noticeVersion: decision.noticeVersion }
}
