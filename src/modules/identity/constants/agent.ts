export const AGENT_STATES = ["provisioned", "ready", "paused", "suspended", "deleting", "deleted"] as const

export const AGENT_TRANSITION_REASONS = ["provisioned", "readiness_passed"] as const

export const ACTIVATABLE_AGENT_STATES = ["provisioned"] as const

export const ACCOUNT_AVATAR_STYLE = "thumbs" as const

export const ACTIVATED_AGENT_STATES = ["ready", "paused", "suspended"] as const

export const AGENT_ERRORS = [
  "unauthenticated",
  "agent_store_unavailable",
  "agent_not_activatable",
  "readiness_evidence_missing",
] as const
