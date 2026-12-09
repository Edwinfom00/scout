import "server-only"
import type { PrivateInferenceDecision, PrivateInferenceRequest } from "@/modules/consent/@types"
import { getConsentService } from "@/modules/consent/server/consent"
import { decidePrivateInference } from "@/modules/consent/server/private-inference"

export async function getPrivateInferenceDecisionForUser(
  userId: string,
  request: PrivateInferenceRequest,
): Promise<PrivateInferenceDecision> {
  const status = await getConsentService().getAiProcessingStatus(userId)
  if (!status.ok) return { allowed: false, reason: "consent_store_unavailable" }
  return decidePrivateInference(status.value, request)
}
