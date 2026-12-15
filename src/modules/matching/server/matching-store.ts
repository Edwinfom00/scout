import type {
  FeedbackKind,
  FeedbackRecord,
  MatchOutcome,
  OpportunityFilter,
  OpportunityStateRecord,
  OpportunityUserState,
  SearchRunCounters,
  SearchRunFailure,
  SearchRunPlan,
  SearchRunRecord,
  SearchRunState,
  SearchRunTrigger,
  SemanticAnalysis,
  StoredEvaluation,
} from "@/modules/matching/@types"

export type NewSearchRun = {
  userId: string
  trigger: SearchRunTrigger
  workKey: string
  correlationId: string
  terms: readonly string[]
  parentRunId: string | null
}

export type RunCheckpoint = {
  cursor: number
  counters: SearchRunCounters
  plan?: SearchRunPlan
  inputFingerprint?: string
  activeMs: number
  leaseExpiresAt: Date
}

export type RunCompletion = {
  state: Exclude<SearchRunState, "running">
  failure: SearchRunFailure | null
  counters: SearchRunCounters
  activeMs: number
  chargedSeconds: number
  completedAt: Date | null
}

export type NewFeedback = {
  userId: string
  opportunityId: string
  kind: FeedbackKind
  opportunityVersion: number
  organizationKey: string
  countryCodes: readonly string[]
  evaluationVersion: string | null
  score: number | null
  sessionId: string | null
}

export type StoredAnalysis = {
  analysis: SemanticAnalysis | null
  inputTokens: number | null
  outputTokens: number | null
}

export type MatchListRow = { evaluation: StoredEvaluation; state: OpportunityStateRecord | null }

export type MatchStatistics = {
  evaluated: number
  byOutcome: Readonly<Record<MatchOutcome, number>>
  byState: Readonly<Record<OpportunityUserState, number>>
  newSincePresented: number
  feedback: number
}

export type MatchingStore = {
  createRun(run: NewSearchRun): Promise<{ run: SearchRunRecord; created: boolean }>
  attachTriggerRun(runId: string, triggerRunId: string): Promise<void>
  claimRun(runId: string, now: Date, leaseUntil: Date): Promise<SearchRunRecord | null>
  checkpoint(runId: string, checkpoint: RunCheckpoint): Promise<boolean>
  finishRun(runId: string, completion: RunCompletion): Promise<void>
  transitionRun(runId: string, userId: string, from: readonly SearchRunState[], to: SearchRunState): Promise<SearchRunRecord | null>
  getRun(runId: string): Promise<SearchRunRecord | null>
  getRunForUser(userId: string, runId: string): Promise<SearchRunRecord | null>
  listRuns(userId: string, limit: number): Promise<SearchRunRecord[]>
  lastCompletedRun(userId: string): Promise<SearchRunRecord | null>
  countRunsSince(userId: string, since: Date, triggers: readonly SearchRunTrigger[]): Promise<number>
  reapExpiredLeases(now: Date): Promise<SearchRunRecord[]>
  getEvaluations(userId: string, opportunityIds: readonly string[]): Promise<StoredEvaluation[]>
  upsertEvaluations(evaluations: readonly StoredEvaluation[]): Promise<number>
  getStates(userId: string, opportunityIds: readonly string[]): Promise<OpportunityStateRecord[]>
  setState(record: Omit<OpportunityStateRecord, "presentedAt" | "updatedAt">, at: Date): Promise<void>
  markPresented(userId: string, opportunityIds: readonly string[], at: Date): Promise<number>
  insertFeedback(feedback: NewFeedback): Promise<FeedbackRecord>
  listFeedback(userId: string, opportunityId?: string): Promise<FeedbackRecord[]>
  retractFeedback(userId: string, feedbackId: string, at: Date): Promise<FeedbackRecord | null>
  getAnalysis(userId: string, cacheKey: string): Promise<StoredAnalysis | null>
  saveAnalysis(userId: string, cacheKey: string, opportunityId: string, analysis: StoredAnalysis & { promptVersion: string; modelKey: string }): Promise<void>
  listMatches(userId: string, filter: OpportunityFilter): Promise<{ rows: MatchListRow[]; nextCursor: string | null; total: number }>
  statistics(userId: string): Promise<MatchStatistics>
}
