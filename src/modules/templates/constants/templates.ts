export const TEMPLATE_CATALOG_VERSION = "1"

export const TEMPLATE_KEYS = [
  "recruiter_outreach",
  "application_cover_note",
  "follow_up",
  "interview_thank_you",
] as const

export const TEMPLATE_PURPOSES = {
  recruiter_outreach: "outreach",
  application_cover_note: "application",
  follow_up: "follow_up",
  interview_thank_you: "thank_you",
} as const

export const TEMPLATE_MODES = ["copilot", "autopilot"] as const

export const TEMPLATE_DEFAULT_MODES = ["copilot"] as const

export const TEMPLATE_LANGUAGES = ["en", "fr"] as const

export const TEMPLATE_VARIABLES = [
  "recipient_name",
  "company_name",
  "role_title",
  "my_name",
  "my_headline",
] as const

export const TEMPLATE_LIMITS = {
  subjectMin: 1,
  subjectMax: 160,
  bodyMin: 20,
  bodyMax: 3000,
} as const

export const TEMPLATE_VARIABLE_PATTERN = /\{\{\s*([a-z_]+)\s*\}\}/g

export const TEMPLATES_ERRORS = ["invalid_input", "unauthenticated", "templates_store_unavailable"] as const

export const TEMPLATE_ISSUE_CODES = [
  "required",
  "too_short",
  "too_long",
  "unknown_variable",
  "invalid_value",
] as const
