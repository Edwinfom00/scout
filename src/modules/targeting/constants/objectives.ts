export const CAREER_OBJECTIVES_SCHEMA_VERSION = 1

export const SENIORITY_LEVELS = [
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

export const TARGET_EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "freelance",
  "temporary",
  "internship",
  "apprenticeship",
] as const

export const ROLE_PRIORITIES = ["primary", "preferred", "acceptable"] as const

export const PAY_PERIODS = ["year", "month", "day", "hour"] as const

export const UNPUBLISHED_PAY_HANDLING = ["review", "exclude"] as const

export const CAREER_OBJECTIVES_LIMITS = {
  roles: 10,
  roleTitle: 80,
  alternativeTitles: 8,
  term: 60,
  organization: 120,
  industries: 15,
  skills: 30,
  excludedKeywords: 30,
  excludedOrganizations: 30,
  excludedIndustries: 15,
  amountMin: 1,
  amountMax: 100_000_000,
  amountDecimals: 2,
} as const

export const CAREER_OBJECTIVES_ISSUES = [
  "required",
  "invalid_value",
  "too_many",
  "too_long",
  "roles_required",
  "seniority_required",
  "employment_required",
  "duplicate_role",
  "conflicting_term",
  "unknown_currency",
  "amount_out_of_range",
  "range_inverted",
] as const

export const CAREER_OBJECTIVES_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "targeting_store_unavailable",
  "currency_data_unavailable",
] as const

export const CURRENCY_CACHE_TTL_MS = 60 * 60 * 1000

export const CAREER_OBJECTIVES_SECTIONS = [
  "roles",
  "employmentTypes",
  "industries",
  "skills",
  "compensation",
  "exclusions",
] as const

export const CAREER_FIT_RULE_VERSION = "career-fit.1"

export const MONTHS_PER_YEAR = 12

export const CAREER_FIT_OUTCOMES = ["eligible", "review", "excluded"] as const

export const CAREER_FIT_REASONS = [
  "title_match",
  "seniority_match",
  "employment_match",
  "compensation_meets_minimum",
  "industry_match",
] as const

export const CAREER_FIT_CONDITIONS = [
  "title_unmatched",
  "compensation_unpublished",
  "compensation_incomparable",
] as const

export const CAREER_FIT_CONCERNS = [
  "seniority_unknown",
  "employment_unknown",
  "compensation_below_target",
] as const

export const CAREER_FIT_EXCLUSIONS = [
  "organization_excluded",
  "keyword_excluded",
  "industry_excluded",
  "seniority_mismatch",
  "employment_mismatch",
  "compensation_below_minimum",
  "compensation_unpublished",
] as const

export const OBJECTIVES_ASSIST_LIMITS = {
  roles: 4,
  industries: 6,
  skills: 8,
  reason: 140,
  profileRoles: 12,
  profileSkills: 50,
  summary: 600,
  headline: 160,
} as const

export const OBJECTIVES_ASSIST_ERRORS = [
  "invalid_input",
  "assist_not_configured",
  "rate_limited",
  "assist_unavailable",
  "nothing_found",
] as const
