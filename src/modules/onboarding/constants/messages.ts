export const ONBOARDING_VALIDATION_MESSAGES = {
  acknowledgementRequired: "acknowledgementRequired",
  decisionRequired: "decisionRequired",
} as const

export const ONBOARDING_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "notice_unavailable",
  "notice_changed",
  "store_unavailable",
] as const

export const PERSONA_STAGE_ERRORS = ["invalid_input", "unauthenticated", "store_unavailable"] as const

export const PROFILE_STAGE_ERRORS = ["invalid_input", "unauthenticated", "store_unavailable"] as const

export const PROFILE_ASSIST_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "consent_required",
  "assist_not_configured",
  "rate_limited",
  "assist_unavailable",
  "nothing_found",
] as const

export const PROFILE_ASSIST_STATES = ["available", "consent_required", "not_configured"] as const

export const PROFILE_ASSIST_INFERENCE = {
  purpose: "profile_extraction",
  providerKey: "deepseek",
  dataClasses: ["profile_facts"],
} as const
