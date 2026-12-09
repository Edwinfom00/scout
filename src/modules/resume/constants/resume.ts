export const RESUME_KINDS = ["master"] as const

export const MASTER_RESUME_KIND = "master" as const

export const RESUME_LANGUAGES = ["en", "fr"] as const

export const DEFAULT_RESUME_LANGUAGE = "en" as const

export const RESUME_ASSISTANCE_MODES = ["none", "ai"] as const

export const RESUME_ORIGINS = ["generated", "edited"] as const

export const RESUME_TEXT_ORIGINS = ["fact", "assisted", "edited"] as const

export const RESUME_GENERATION_STATUSES = ["queued", "generating", "rendering", "ready", "failed"] as const

export const RESUME_GENERATION_ACTIVE_STATUSES = ["queued", "generating", "rendering"] as const

export const RESUME_RENDER_STATUSES = ["queued", "rendering", "ready", "failed"] as const

export const RESUME_RENDER_ACTIVE_STATUSES = ["queued", "rendering"] as const

export const RESUME_GENERATION_FAILURES = [
  "dispatch_failed",
  "profile_changed",
  "consent_required",
  "assist_unavailable",
  "verification_failed",
  "render_failed",
  "interrupted",
] as const

export const RESUME_RENDER_FAILURES = [
  "dispatch_failed",
  "storage_unconfigured",
  "storage_failed",
  "render_failed",
  "interrupted",
] as const

export const RESUME_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "stage_locked",
  "profile_not_confirmed",
  "profile_changed",
  "consent_required",
  "assist_not_configured",
  "generation_unavailable",
  "generation_in_progress",
  "rate_limited",
  "not_found",
  "version_conflict",
  "unsupported_claims",
  "render_not_ready",
  "hash_mismatch",
  "download_unavailable",
  "store_unavailable",
] as const

export const RESUME_CLAIM_REJECTIONS = [
  "empty",
  "too_long",
  "unsupported_number",
  "contact_detail",
  "inflated_claim",
  "unsupported_term",
] as const

export const RESUME_STAGES = ["queued", "composing", "assisting", "verifying", "rendering", "storing", "ready", "failed"] as const

export const RESUME_LIMITS = {
  holderName: 120,
  text: 1200,
  bullet: 300,
  bullets: 6,
  description: 600,
  claimGrowthFactor: 2,
  claimGrowthAllowance: 240,
  generationsPerHour: 10,
  staleAfterMs: 15 * 60 * 1000,
  fileName: 80,
} as const

export const RESUME_GENERATOR_VERSION = "1"

export const RESUME_RENDERER_VERSION = "2"

export const RESUME_TASK_IDS = {
  generate: "resume.generate",
  render: "resume.render",
} as const

export const RESUME_PDF_CONTENT_TYPE = "application/pdf"

export const RESUME_SVG_CONTENT_TYPE = "image/svg+xml; charset=utf-8"

export const RESUME_ASSIST_INFERENCE = {
  purpose: "document_drafting",
  providerKey: "deepseek",
  dataClasses: ["profile_facts"],
} as const

export const RESUME_ROUTES = {
  preview: (resumeVersionId: string) => `/api/resume/versions/${encodeURIComponent(resumeVersionId)}/preview`,
  templatePreview: (templateKey: string, language: string) =>
    `/api/resume/templates/${encodeURIComponent(templateKey)}/preview?language=${encodeURIComponent(language)}`,
} as const
