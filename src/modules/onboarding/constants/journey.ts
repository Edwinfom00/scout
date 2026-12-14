export const ONBOARDING_JOURNEY_VERSION = "1"

export const ONBOARDING_STAGE_KEYS = [
  "account_and_notices",
  "ai_consent",
  "persona",
  "professional_knowledge",
  "validated_cv",
  "geography",
  "career_objectives",
  "tool_connections",
  "autonomy_boundaries",
  "agreement",
  "activation",
] as const

export const ONBOARDING_STAGE_STATES = [
  "not_started",
  "in_progress",
  "completed",
  "skipped",
  "invalidated",
] as const

export const AVAILABLE_ONBOARDING_STAGES = [
  "account_and_notices",
  "ai_consent",
  "persona",
  "professional_knowledge",
  "validated_cv",
  "geography",
  "career_objectives",
  "tool_connections",
  "autonomy_boundaries",
] as const satisfies readonly (typeof ONBOARDING_STAGE_KEYS)[number][]

export const BASE_NOTICE_DOCUMENT_KIND = "privacy_notice" as const

export const AGREEMENT_DOCUMENT_KIND = "ai_delegation_agreement" as const

export const EDITABLE_ONBOARDING_STAGES = [
  "ai_consent",
  "persona",
  "professional_knowledge",
  "validated_cv",
  "geography",
  "career_objectives",
  "tool_connections",
] as const satisfies readonly (typeof ONBOARDING_STAGE_KEYS)[number][]

export function isEditableOnboardingStage(value: unknown): value is (typeof EDITABLE_ONBOARDING_STAGES)[number] {
  return (EDITABLE_ONBOARDING_STAGES as readonly unknown[]).includes(value)
}
