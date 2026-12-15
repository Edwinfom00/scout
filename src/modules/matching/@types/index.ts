import type { UIDataTypes, UIMessage } from "ai"
import type { LocationFit } from "@/modules/geography/@types"
import type {
  FEEDBACK_KINDS,
  MATCH_OUTCOMES,
  MATCHING_ERRORS,
  OPPORTUNITY_USER_STATES,
  SCORE_COMPONENTS,
  SEARCH_RUN_FAILURES,
  SEARCH_RUN_STATES,
  SEARCH_RUN_TRIGGERS,
} from "@/modules/matching/constants/matching"
import type { SEARCH_ASSISTANT_ERRORS, SEARCH_ASSISTANT_SCOPES } from "@/modules/matching/constants/search-assistant"
import type {
  FreshnessState,
  OpportunityPayPeriod,
  OpportunityWorkplaceMode,
  Provenance,
  VerificationState,
} from "@/modules/opportunity-index/@types"
import type { CareerFit } from "@/modules/targeting/@types"

type Member<T extends readonly unknown[]> = T[number]

export type MatchOutcome = Member<typeof MATCH_OUTCOMES>

export type ScoreComponent = Member<typeof SCORE_COMPONENTS>

export type SearchRunTrigger = Member<typeof SEARCH_RUN_TRIGGERS>

export type SearchRunState = Member<typeof SEARCH_RUN_STATES>

export type SearchRunFailure = Member<typeof SEARCH_RUN_FAILURES>

export type FeedbackKind = Member<typeof FEEDBACK_KINDS>

export type OpportunityUserState = Member<typeof OPPORTUNITY_USER_STATES>

export type MatchingError = Member<typeof MATCHING_ERRORS>

export type MatchingResult<T> = { ok: true; value: T } | { ok: false; error: MatchingError }

export type MatchSubject = { userId: string; sessionId: string | null }

export type ComponentScore = {
  score: number | null
  weight: number
  basis: string
}

export type MatchEvidence = {
  kind: "skill" | "title" | "requirement" | "language" | "semantic"
  label: string
  excerpt: string
}

export type MatchSignal = {
  code: string
  detail: string | null
}

export type SemanticAnalysis = {
  roleRelevance: number
  transferableSkills: readonly string[]
  concerns: readonly string[]
  quotes: readonly string[]
  promptVersion: string
  modelKey: string
}

export type MatchEvaluation = {
  evaluationVersion: string
  outcome: MatchOutcome
  score: number
  confidence: number
  components: Readonly<Record<ScoreComponent, ComponentScore>>
  positives: readonly MatchSignal[]
  missingRequirements: readonly string[]
  mismatches: readonly MatchSignal[]
  concerns: readonly MatchSignal[]
  reviewConditions: readonly MatchSignal[]
  evidence: readonly MatchEvidence[]
  feedbackAdjustment: number
  careerFit: CareerFit
  locationFit: LocationFit
  semantic: SemanticAnalysis | null
}

export type MatchProfile = {
  userId: string
  profileVersionId: string
  profileHash: string
  objectivesVersionId: string
  objectivesHash: string
  geographyVersionId: string
  geographyHash: string
  skills: readonly string[]
  languages: readonly string[]
  experienceMonths: number
  objectives: import("@/modules/targeting/@types").CareerObjectivesContent
  geography: import("@/modules/geography/@types").GeographicTargetContent
}

export type FeedbackSignal = {
  code: "feedback_organization_declined" | "feedback_location_declined" | "feedback_organization_interest"
  key: string
  adjustment: number
  feedbackIds: readonly string[]
}

export type SearchRunCounters = {
  candidates: number
  evaluated: number
  reused: number
  eligible: number
  review: number
  excluded: number
  newMatches: number
  aiCalls: number
  aiCacheHits: number
  aiInputTokens: number
  aiOutputTokens: number
  sourcesDue: number
  sourcesDispatched: number
  sourcesFresh: number
}

export type SearchRunPlan = {
  inputFingerprint: string
  terms: readonly string[]
  userTerms: readonly string[]
  countryCodes: readonly string[]
  includeRemote: boolean
  excludedOrganizationKeys: readonly string[]
  previousRunId: string | null
  previousCompletedAt: string | null
  inputsChangedSinceLastRun: boolean
  dismissedCount: number
  savedCount: number
}

export type SearchRunRecord = {
  id: string
  sequence: number
  userId: string
  trigger: SearchRunTrigger
  state: SearchRunState
  workKey: string
  correlationId: string
  triggerRunId: string | null
  attempts: number
  terms: readonly string[]
  inputFingerprint: string | null
  plan: SearchRunPlan | null
  cursor: number
  counters: SearchRunCounters
  failure: SearchRunFailure | null
  activeMs: number
  chargedSeconds: number
  parentRunId: string | null
  leaseExpiresAt: Date | null
  createdAt: Date
  startedAt: Date | null
  completedAt: Date | null
}

export type MatchFacets = {
  title: string
  organization: string
  organizationKey: string
  workplaceMode: OpportunityWorkplaceMode
  countryCodes: readonly string[]
  publishedAt: Date | null
}

export type StoredEvaluation = {
  userId: string
  opportunityId: string
  opportunityVersion: number
  facets: MatchFacets
  inputFingerprint: string
  evaluation: MatchEvaluation
  outcome: MatchOutcome
  score: number
  runId: string | null
  firstMatchedAt: Date
  evaluatedAt: Date
}

export type OpportunityStateRecord = {
  userId: string
  opportunityId: string
  state: OpportunityUserState
  interested: boolean
  dismissedVersion: number | null
  presentedAt: Date | null
  updatedAt: Date
}

export type FeedbackRecord = {
  id: string
  userId: string
  opportunityId: string
  kind: FeedbackKind
  opportunityVersion: number
  organizationKey: string
  countryCodes: readonly string[]
  evaluationVersion: string | null
  score: number | null
  createdAt: Date
  retractedAt: Date | null
}

export type CardReason = { code: string; detail: string | null }

export type OpportunityCard = {
  opportunityId: string
  version: number
  title: string
  organization: string
  organizationWebsite: string | null
  department: string | null
  places: readonly string[]
  workplaceMode: OpportunityWorkplaceMode
  employmentType: string | null
  seniority: string | null
  salary: { minimum: number | null; maximum: number | null; currency: string; period: OpportunityPayPeriod | null } | null
  excerpt: string | null
  publishedAt: Date | null
  firstSeenAt: Date
  freshness: FreshnessState
  verification: VerificationState
  provenance: readonly (Provenance & { label: string; sourceUrl: string; firstSeenAt: Date; lastObservedAt: Date })[]
  applicationUrl: string
  match: {
    outcome: MatchOutcome
    score: number
    confidence: number
    topReasons: readonly CardReason[]
    topConcerns: readonly CardReason[]
    evaluatedAt: Date
  }
  state: OpportunityUserState
  isNew: boolean
  changedSinceDismissal: boolean
}

export type OpportunityDetail = OpportunityCard & {
  description: string | null
  responsibilities: readonly string[]
  requirements: readonly string[]
  requiredSkills: readonly string[]
  preferredSkills: readonly string[]
  languages: readonly string[]
  education: string | null
  sponsorship: string
  evaluation: MatchEvaluation
  feedback: readonly FeedbackRecord[]
}

export type OpportunityFilter = {
  outcomes: readonly MatchOutcome[]
  states: readonly OpportunityUserState[]
  minimumScore: number
  workplaceModes: readonly OpportunityWorkplaceMode[]
  countryCodes: readonly string[]
  query: string | null
  onlyNew: boolean
  sort: "score" | "recent"
  cursor: string | null
  limit: number
}

export type OpportunityPage = {
  items: readonly OpportunityCard[]
  nextCursor: string | null
  total: number
}

export type DiscoveryStatistics = {
  index: import("@/modules/opportunity-index/@types").IndexStatistics
  user: {
    evaluated: number
    eligible: number
    review: number
    excluded: number
    saved: number
    dismissed: number
    applied: number
    newSincePresented: number
    feedback: number
    lastRunAt: Date | null
  }
  usage: {
    periodStart: Date
    chargedSeconds: number
    reservedSeconds: number
    remainingSeconds: number
    ceilingSeconds: number
  }
}

export type OpportunityFeedFilters = Omit<OpportunityFilter, "cursor" | "limit">

export type SearchPlanPreview = SearchRunPlan & { learnedSignals: readonly FeedbackSignal[] }

export type FeedbackOutcome = { feedback: FeedbackRecord; state: OpportunityStateRecord }

export type LearnedSearchSignals = { signals: readonly FeedbackSignal[]; feedback: readonly FeedbackRecord[] }

export type DiscoveryInsights = {
  statistics: MatchingResult<DiscoveryStatistics>
  learned: MatchingResult<LearnedSearchSignals>
}

export type OpportunitiesPreview = {
  items: readonly OpportunityCard[]
  total: number
  lastRunAt: Date | null
}

export type SearchAssistantScope = Member<typeof SEARCH_ASSISTANT_SCOPES>

export type SearchAssistantError = Member<typeof SEARCH_ASSISTANT_ERRORS>

export type CollectionSearchInput = {
  keyword?: string
  workplaceModes?: ("onsite" | "hybrid" | "remote")[]
  countryCodes?: string[]
  onlyNew?: boolean
  minimumScore?: number
  sort?: "score" | "recent"
}

export type CollectionSearchItem = {
  opportunityId: string
  title: string
  organization: string
  place: string | null
  workplaceMode: OpportunityWorkplaceMode
  relevance: number
  outcome: MatchOutcome
}

export type CollectionSearchOutput =
  | { ok: true; total: number; filters: OpportunityFeedFilters; items: CollectionSearchItem[] }
  | { ok: false; error: MatchingError }

export type WebSearchInput = { terms: string[] }

export type WebSearchOutput = { ok: true; runId: string; terms: string[] } | { ok: false; error: MatchingError }

export type SearchAssistantTools = {
  search_collection: { input: CollectionSearchInput; output: CollectionSearchOutput }
  search_web: { input: WebSearchInput; output: WebSearchOutput }
}

export type SearchAssistantRequestOptions = { scope: SearchAssistantScope; remoteOnly: boolean }

export type SearchAssistantMessage = UIMessage<SearchAssistantRequestOptions, UIDataTypes, SearchAssistantTools>
