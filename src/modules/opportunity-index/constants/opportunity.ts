export const NORMALIZATION_VERSION = "opportunity-normalization.1"

export const CANONICALIZATION_RULES_VERSION = "opportunity-canonicalization.1"

export const OPPORTUNITY_EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "freelance",
  "temporary",
  "internship",
  "apprenticeship",
] as const

export const OPPORTUNITY_SENIORITY_LEVELS = [
  "entry",
  "junior",
  "mid",
  "senior",
  "lead",
  "principal",
  "manager",
  "director",
  "executive",
] as const

export const OPPORTUNITY_WORKPLACE_MODES = ["onsite", "hybrid", "remote", "unspecified"] as const

export const OPPORTUNITY_SPONSORSHIP = ["offered", "not_offered", "unknown"] as const

export const OPPORTUNITY_PAY_PERIODS = ["year", "month", "week", "day", "hour"] as const

export const OPPORTUNITY_STATUSES = ["open", "closed"] as const

export const SOURCE_RECORD_STATUSES = ["open", "closed"] as const

export const FRESHNESS_STATES = ["current", "aging", "stale", "expired"] as const

export const VERIFICATION_STATES = ["verified", "partial", "unverified"] as const

export const FIELD_METHODS = ["source_structured", "source_text", "derived", "absent"] as const

export const PLACE_RESOLUTIONS = ["exact", "inferred", "country_only", "unresolved"] as const

export const LINK_RULES = [
  "source_listing",
  "canonical_url",
  "cross_source_identity",
  "content_fingerprint",
  "new_opportunity",
] as const

export const OPPORTUNITY_LIMITS = {
  title: 300,
  organization: 200,
  descriptionText: 20_000,
  sectionItems: 25,
  sectionItem: 400,
  skills: 40,
  languages: 10,
  places: 10,
  placeLabel: 200,
  listingKey: 300,
  url: 2_000,
  department: 120,
  rawPayloadBytes: 60_000,
} as const

export const FRESHNESS_POLICY = {
  currentHours: 36,
  agingHours: 24 * 7,
  maximumPostingAgeDays: 120,
} as const

export const SEARCH_LIMITS = {
  pageSize: 25,
  maxPageSize: 100,
  queryLength: 200,
  candidateBatch: 200,
} as const

export const PROVENANCE_CHANNELS = ["public_ats", "user_connector", "user_supplied", "external_search"] as const

export const SOURCE_ID_CHANNELS = { ats: "public_ats", search: "external_search" } as const
