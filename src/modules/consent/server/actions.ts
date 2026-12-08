"use server"

import type {
  AiProcessingDecisionRecord,
  ConsentResult,
  LegalAcceptanceRecord,
} from "@/modules/consent/@types"
import { toConsentSubject } from "@/modules/consent/server/auth-contract"
import { getConsentService } from "@/modules/consent/server/consent"
import { getCurrentSession } from "@/modules/identity/server/queries"

export async function acceptLegalDocument(
  input: unknown,
): Promise<ConsentResult<LegalAcceptanceRecord>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getConsentService().accept(toConsentSubject(session), input, "web_review_form")
}

export async function revokeLegalAcceptance(
  input: unknown,
): Promise<ConsentResult<LegalAcceptanceRecord>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getConsentService().revoke(toConsentSubject(session).userId, input)
}

export async function recordAiProcessingDecision(
  input: unknown,
): Promise<ConsentResult<AiProcessingDecisionRecord>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getConsentService().recordAiProcessingDecision(
    toConsentSubject(session),
    input,
    "web_review_form",
  )
}
