export const READINESS_GATES = [
  "base_notice",
  "ai_consent",
  "persona",
  "professional_profile",
  "validated_cv",
  "geography",
  "career_objectives",
  "tool_connections",
  "delegation_mode",
  "delegation_policy",
  "agreement",
  "agent",
] as const

export const READINESS_REASONS = [
  "notice_not_acknowledged",
  "ai_consent_not_decided",
  "ai_consent_declined",
  "persona_not_confirmed",
  "profile_not_confirmed",
  "cv_not_approved",
  "cv_invalidated",
  "geography_not_confirmed",
  "objectives_not_confirmed",
  "connections_not_decided",
  "mode_not_selected",
  "policy_not_approved",
  "policy_outdated",
  "agreement_unavailable",
  "agreement_not_accepted",
  "agreement_reconsent_required",
  "agent_unavailable",
] as const

export const READINESS_STATUSES = ["ready", "not_ready"] as const

export const ACTIVATION_STAGE_STATES = ["active", "not_activated"] as const

export const ACTIVATION_STAGE_ERRORS = [
  "unauthenticated",
  "stage_locked",
  "not_ready",
  "agent_unavailable",
  "store_unavailable",
] as const
