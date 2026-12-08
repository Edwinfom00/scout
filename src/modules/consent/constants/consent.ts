export const LEGAL_DOCUMENT_KINDS = ["ai_delegation_agreement", "privacy_notice"] as const

export const AI_PROCESSING_NOTICE_KIND = "ai_processing_notice" as const

export const AI_PROCESSING_DECISIONS = ["granted", "declined"] as const

export const AI_PROCESSING_CONSENT_STATES = [
  "granted",
  "declined",
  "not_decided",
  "redecision_required",
  "notice_unavailable",
  "record_mismatch",
] as const

export const LEGAL_DOCUMENT_STATUSES = ["draft", "published"] as const

export const RECONSENT_REQUIREMENTS = ["required", "not_required"] as const

export const LEGAL_DOCUMENT_LANGUAGES = ["en"] as const

export const ACCEPTANCE_CAPTURE_METHODS = ["web_review_form"] as const

export const REVOCATION_ACTORS = ["user", "operator"] as const

export const REVOCATION_REASONS = ["user_withdrawn", "operator_withdrawn"] as const

export const CONSENT_OPERATIONS = [
  "platform_access",
  "external_connection",
  "agent_activation",
] as const

export const LEGAL_CONSENT_STATES = [
  "accepted",
  "not_accepted",
  "reconsent_required",
  "withdrawn",
  "document_unavailable",
  "record_mismatch",
] as const

export const CONSENT_DENIAL_REASONS = [
  "not_accepted",
  "reconsent_required",
  "withdrawn",
  "document_unavailable",
  "record_mismatch",
  "consent_store_unavailable",
] as const

export const CONSENT_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "document_unavailable",
  "version_not_current",
  "content_hash_mismatch",
  "acknowledgements_incomplete",
  "nothing_to_revoke",
  "consent_store_unavailable",
] as const

export const AI_PROCESSING_DATA_CLASSES = [
  "profile_facts",
  "cv_text",
  "target_preferences",
  "geographic_preferences",
  "conversation_messages",
] as const

export const AI_PROCESSING_PURPOSES = [
  "profile_extraction",
  "opportunity_ranking",
  "document_drafting",
  "agent_conversation",
] as const

export const OPERATION_REQUIREMENTS = {
  platform_access: ["ai_delegation_agreement"],
  external_connection: ["ai_delegation_agreement"],
  agent_activation: ["ai_delegation_agreement"],
} as const satisfies Record<
  (typeof CONSENT_OPERATIONS)[number],
  readonly (typeof LEGAL_DOCUMENT_KINDS)[number][]
>

export const CONTENT_HASH_PATTERN = /^[a-f0-9]{64}$/

export const LEGAL_DOCUMENT_LIMITS = {
  minimumSubstantiveWords: 4000,
  maxAcknowledgedSections: 64,
  maxSectionIdLength: 64,
  maxVersionLength: 32,
} as const
