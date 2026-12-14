export const POLICY_SCHEMA_VERSION = "1"

export const POLICY_GENERATOR_VERSION = "2"

export const POLICY_LANGUAGES = ["en", "fr"] as const

export const POLICY_DEFAULT_LANGUAGE = "en"

export const POLICY_MIN_PAGES = 10

export const POLICY_WEEKLY_EXECUTION_HOURS = 5

export const POLICY_SECTION_KEYS = [
  "identity_and_evidence",
  "career_goals",
  "geography",
  "compensation",
  "opportunity_scoring",
  "resume_use",
  "communication",
  "applications",
  "connected_tools",
  "authority_matrix",
  "privacy",
  "platform_and_ethics",
  "execution_budget",
  "durable_execution",
  "required_confirmations",
  "oversight_and_change",
] as const

export const POLICY_MATERIAL_SECTIONS = [
  "communication",
  "connected_tools",
  "authority_matrix",
  "required_confirmations",
] as const

export const POLICY_ACTION_STATES = ["granted", "withheld", "not_eligible"] as const

export const POLICY_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "policy_store_unavailable",
  "boundaries_incomplete",
  "policy_below_minimum",
  "policy_not_found",
  "policy_outdated",
  "policy_hash_mismatch",
  "acknowledgements_incomplete",
] as const
