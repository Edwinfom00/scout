export const RELEVANCE_VERSION = "relevance.1"

export const MATCH_ANALYSIS_PROMPT_VERSION = "match-analysis.1"

export const MATCH_OUTCOMES = ["eligible", "review", "excluded"] as const

export const SCORE_COMPONENTS = ["role", "skills", "experience", "location", "compensation", "freshness"] as const

export const COMPONENT_WEIGHTS = {
  role: 25,
  skills: 25,
  experience: 15,
  location: 15,
  compensation: 8,
  freshness: 12,
} as const

export const SEARCH_RUN_TRIGGERS = ["manual", "scheduled", "follow_up", "resumed"] as const

export const SEARCH_RUN_STATES = ["queued", "running", "completed", "partial", "failed", "cancelled", "budget_paused"] as const

export const SEARCH_RUN_FAILURES = [
  "inputs_missing",
  "agent_not_active",
  "budget_exhausted",
  "candidate_limit_reached",
  "store_unavailable",
  "interrupted",
  "dispatch_failed",
] as const

export const FEEDBACK_KINDS = [
  "interested",
  "not_interested",
  "saved",
  "dismissed",
  "already_applied",
  "not_relevant",
  "incorrect_match",
  "wrong_location",
  "salary_mismatch",
] as const

export const NEGATIVE_FEEDBACK = ["not_interested", "dismissed", "not_relevant", "incorrect_match"] as const

export const POSITIVE_FEEDBACK = ["interested", "saved", "already_applied"] as const

export const OPPORTUNITY_USER_STATES = ["new", "saved", "dismissed", "applied"] as const

export const FEEDBACK_SIGNAL_POLICY = {
  minimumConsistentSignals: 2,
  organizationDeclinedPenalty: 10,
  locationDeclinedPenalty: 8,
  organizationInterestBonus: 5,
} as const

export const SEARCH_RUN_POLICY = {
  candidatePageSize: 200,
  maxCandidatesPerRun: 2_000,
  runLeaseMinutes: 15,
  estimatedAutonomousSeconds: 120,
  followUpDelayMinutes: 10,
  maxRunsPerUserPerHour: 6,
  scheduledIntervalHours: 24,
  scheduledUsersPerTick: 50,
} as const

export const MATCH_ASSIST_INFERENCE = {
  purpose: "opportunity_ranking",
  providerKey: "deepseek",
  dataClasses: ["profile_facts", "target_preferences"],
} as const

export const MATCH_ASSIST_LIMITS = {
  descriptionCharacters: 6_000,
  quotes: 4,
  quoteLength: 240,
  transferableSkills: 8,
  concerns: 4,
  concernLength: 160,
  maxOutputTokens: 600,
} as const

export const MATCHING_TASK_IDS = {
  runSearch: "matching.run-search",
  scheduledSearches: "matching.scheduled-searches",
} as const

export const MATCHING_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "not_found",
  "inputs_missing",
  "rate_limited",
  "store_unavailable",
  "dispatch_failed",
  "not_cancellable",
  "not_resumable",
] as const

export const OPPORTUNITY_LIST_LIMITS = {
  pageSize: 20,
  maxPageSize: 50,
  excerptLength: 280,
  topReasons: 3,
} as const

export const SEARCH_TERMS_LIMITS = {
  terms: 10,
  termLength: 60,
} as const
