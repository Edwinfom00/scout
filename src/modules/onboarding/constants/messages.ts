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

export const AGREEMENT_STAGE_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "stage_locked",
  "agreement_unavailable",
  "agreement_changed",
  "acknowledgements_incomplete",
  "store_unavailable",
] as const

export const PERSONA_STAGE_ERRORS = ["invalid_input", "unauthenticated", "store_unavailable"] as const

export const PROFILE_STAGE_ERRORS = ["invalid_input", "unauthenticated", "store_unavailable"] as const

export const GEOGRAPHY_STAGE_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "stage_locked",
  "store_unavailable",
  "place_data_unavailable",
] as const

export const CAREER_OBJECTIVES_STAGE_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "stage_locked",
  "store_unavailable",
  "currency_data_unavailable",
] as const

export const TOOL_CONNECTIONS_STAGE_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "stage_locked",
  "store_unavailable",
  "authorization_required",
  "already_connected",
  "connections_unavailable",
  "provider_unavailable",
  "toolkit_unavailable",
] as const

export const AUTONOMY_STAGE_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "stage_locked",
  "store_unavailable",
  "autopilot_required",
  "connection_not_eligible",
  "boundaries_incomplete",
  "policy_below_minimum",
  "policy_not_found",
  "policy_outdated",
  "policy_hash_mismatch",
  "acknowledgements_incomplete",
] as const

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

export const CV_IMPORT_INFERENCE = {
  purpose: "profile_extraction",
  providerKey: "deepseek",
  dataClasses: ["cv_text"],
} as const

export const CV_IMPORT_POLL_INTERVAL_MS = 1500

export const RESUME_POLL_INTERVAL_MS = 1500

export const RESUME_APPROVAL_CHECK_ID = "resume-approval-check"

export const PROFILE_ISSUE_SUMMARY_ID = "profile-issue-summary"

export const PROFILE_DIALOG_KINDS = ["experience", "education", "project", "certification"] as const

export const TOOL_CATALOG_MIN_QUERY = 2

export const TOOL_CATALOG_SEARCH_DELAY_MS = 350
