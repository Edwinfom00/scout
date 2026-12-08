"use server"

import type { PersonaError } from "@/modules/agent-persona/@types"
import { confirmPersona } from "@/modules/agent-persona/server/actions"
import type { ConsentError } from "@/modules/consent/@types"
import { acceptLegalDocument, recordAiProcessingDecision } from "@/modules/consent/server/actions"
import { getLegalDocumentForReview } from "@/modules/consent/server/queries"
import type {
  OnboardingError,
  OnboardingResult,
  PersonaStageError,
  PersonaStageResult,
} from "@/modules/onboarding/@types"
import { BASE_NOTICE_DOCUMENT_KIND } from "@/modules/onboarding/constants/journey"
import { acknowledgeNoticeSchema } from "@/modules/onboarding/validators/acknowledge-notice"
import { aiConsentDecisionSchema } from "@/modules/onboarding/validators/ai-consent-decision"

const CONSENT_TO_ONBOARDING_ERRORS: Record<ConsentError, OnboardingError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  document_unavailable: "notice_unavailable",
  version_not_current: "notice_changed",
  content_hash_mismatch: "notice_changed",
  acknowledgements_incomplete: "invalid_input",
  nothing_to_revoke: "invalid_input",
  consent_store_unavailable: "store_unavailable",
}

const PERSONA_TO_STAGE_ERRORS: Record<Exclude<PersonaError, "invalid_input">, Exclude<PersonaStageError, "invalid_input">> = {
  unauthenticated: "unauthenticated",
  persona_store_unavailable: "store_unavailable",
}

export async function acknowledgeBaseNotice(input: unknown): Promise<OnboardingResult> {
  const parsed = acknowledgeNoticeSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }

  const document = getLegalDocumentForReview(BASE_NOTICE_DOCUMENT_KIND)
  if (document === null) return { ok: false, error: "notice_unavailable" }

  const result = await acceptLegalDocument({
    documentKind: BASE_NOTICE_DOCUMENT_KIND,
    version: parsed.data.version,
    contentHash: parsed.data.contentHash,
    acknowledgedSectionIds: [...document.requiredAcknowledgements],
    affirmed: true,
  })

  if (!result.ok) return { ok: false, error: CONSENT_TO_ONBOARDING_ERRORS[result.error] }
  return { ok: true }
}

export async function recordAiConsentDecision(input: unknown): Promise<OnboardingResult> {
  const parsed = aiConsentDecisionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }

  const result = await recordAiProcessingDecision({
    noticeVersion: parsed.data.version,
    noticeContentHash: parsed.data.contentHash,
    decision: parsed.data.decision,
  })

  if (!result.ok) return { ok: false, error: CONSENT_TO_ONBOARDING_ERRORS[result.error] }
  return { ok: true }
}

export async function confirmAgentPersona(input: unknown): Promise<PersonaStageResult> {
  const result = await confirmPersona(input)
  if (result.ok) return { ok: true }
  if (result.error === "invalid_input") return { ok: false, error: "invalid_input", issues: result.issues }
  return { ok: false, error: PERSONA_TO_STAGE_ERRORS[result.error] }
}
