export const DELEGATION_CATALOG_VERSION = "1"

export const DELEGATION_MODES = ["discovery", "copilot", "autopilot"] as const

export const ACTION_CLASS_KEYS = ["email.send"] as const

export const ACTION_CONNECTIONS = ["gmail", "outlook"] as const

export const ACTION_CLASSES = [{ actionClass: "email.send", connections: ["gmail", "outlook"] }] as const

export const PLANNED_ACTION_CLASSES = ["application.submit", "calendar.schedule"] as const

export const ACTION_CLASS_DECISIONS = ["granted", "withheld"] as const

export const ACTION_CLASS_DAILY_LIMITS = [1, 3, 5, 10] as const

export const ACTION_CLASS_DISCLOSURE_VERSION = "1"

export const ACTION_CLASS_RULES = [
  "approved_templates_only",
  "verified_recipients_only",
  "daily_limit",
  "stops_on_unknowns",
  "revocable_anytime",
] as const

export const DELEGATION_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "delegation_store_unavailable",
  "autopilot_required",
  "connection_not_eligible",
] as const
