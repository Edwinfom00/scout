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
