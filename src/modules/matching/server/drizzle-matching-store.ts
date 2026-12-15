import "server-only"
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm"
import type { Database } from "@/db"
import { opportunityFeedback, opportunityMatch, opportunityMatchAnalysis, opportunitySearchRun, opportunityUserState } from "@/db/matching-schema"
import type {
  FeedbackKind,
  FeedbackRecord,
  MatchOutcome,
  OpportunityStateRecord,
  OpportunityUserState,
  SearchRunCounters,
  SearchRunFailure,
  SearchRunRecord,
  SearchRunState,
  SearchRunTrigger,
  StoredEvaluation,
} from "@/modules/matching/@types"
import { MATCH_OUTCOMES, OPPORTUNITY_LIST_LIMITS, OPPORTUNITY_USER_STATES } from "@/modules/matching/constants/matching"
import { decodeCursor, encodeCursor } from "@/modules/matching/server/list-cursor"
import type { MatchingStore } from "@/modules/matching/server/matching-store"
import type { OpportunityWorkplaceMode } from "@/modules/opportunity-index/@types"

const PARTIAL_MATCH_RANK_OFFSET = 1000

type RunRow = typeof opportunitySearchRun.$inferSelect
type MatchRow = typeof opportunityMatch.$inferSelect
type StateRow = typeof opportunityUserState.$inferSelect
type FeedbackRow = typeof opportunityFeedback.$inferSelect

export const EMPTY_COUNTERS: SearchRunCounters = {
  candidates: 0,
  evaluated: 0,
  reused: 0,
  eligible: 0,
  review: 0,
  excluded: 0,
  newMatches: 0,
  aiCalls: 0,
  aiCacheHits: 0,
  aiInputTokens: 0,
  aiOutputTokens: 0,
  sourcesDue: 0,
  sourcesDispatched: 0,
  sourcesFresh: 0,
}

function toRun(row: RunRow): SearchRunRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    userId: row.userId,
    trigger: row.trigger as SearchRunTrigger,
    state: row.state as SearchRunState,
    workKey: row.workKey,
    correlationId: row.correlationId,
    triggerRunId: row.triggerRunId,
    attempts: row.attempts,
    terms: row.terms,
    inputFingerprint: row.inputFingerprint,
    plan: row.plan,
    cursor: row.cursor,
    counters: { ...EMPTY_COUNTERS, ...row.counters },
    failure: row.failure as SearchRunFailure | null,
    activeMs: row.activeMs,
    chargedSeconds: row.chargedSeconds,
    parentRunId: row.parentRunId,
    leaseExpiresAt: row.leaseExpiresAt,
    createdAt: row.createdAt,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
  }
}

function toEvaluation(row: MatchRow): StoredEvaluation {
  return {
    userId: row.userId,
    opportunityId: row.opportunityId,
    opportunityVersion: row.opportunityVersion,
    facets: {
      title: row.title,
      organization: row.organization,
      organizationKey: row.organizationKey,
      workplaceMode: row.workplaceMode as OpportunityWorkplaceMode,
      countryCodes: row.countryCodes,
      publishedAt: row.publishedAt,
    },
    inputFingerprint: row.inputFingerprint,
    evaluation: row.evaluation,
    outcome: row.outcome as MatchOutcome,
    score: row.score,
    runId: row.runId,
    firstMatchedAt: row.firstMatchedAt,
    evaluatedAt: row.evaluatedAt,
  }
}

function toState(row: StateRow): OpportunityStateRecord {
  return {
    userId: row.userId,
    opportunityId: row.opportunityId,
    state: row.state as OpportunityUserState,
    interested: row.interested,
    dismissedVersion: row.dismissedVersion,
    presentedAt: row.presentedAt,
    updatedAt: row.updatedAt,
  }
}

function toFeedback(row: FeedbackRow): FeedbackRecord {
  return {
    id: row.id,
    userId: row.userId,
    opportunityId: row.opportunityId,
    kind: row.kind as FeedbackKind,
    opportunityVersion: row.opportunityVersion,
    organizationKey: row.organizationKey,
    countryCodes: row.countryCodes,
    evaluationVersion: row.evaluationVersion,
    score: row.score,
    createdAt: row.createdAt,
    retractedAt: row.retractedAt,
  }
}

function textArray(values: readonly string[]) {
  return sql`array[${sql.join(values.map((value) => sql`${value}`), sql`, `)}]::text[]`
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`)
}

export function createDrizzleMatchingStore(db: Database): MatchingStore {
  return {
    async createRun(run) {
      const [created] = await db
        .insert(opportunitySearchRun)
        .values({ ...run, terms: [...run.terms], counters: EMPTY_COUNTERS })
        .onConflictDoNothing({ target: opportunitySearchRun.workKey })
        .returning()
      if (created) return { run: toRun(created), created: true }
      const [existing] = await db.select().from(opportunitySearchRun).where(eq(opportunitySearchRun.workKey, run.workKey)).limit(1)
      return { run: toRun(existing), created: false }
    },

    async attachTriggerRun(runId, triggerRunId) {
      await db.update(opportunitySearchRun).set({ triggerRunId }).where(eq(opportunitySearchRun.id, runId))
    },

    async claimRun(runId, now, leaseUntil) {
      const [row] = await db
        .update(opportunitySearchRun)
        .set({
          state: "running",
          attempts: sql`${opportunitySearchRun.attempts} + 1`,
          leaseExpiresAt: leaseUntil,
          startedAt: sql`coalesce(${opportunitySearchRun.startedAt}, ${now.toISOString()}::timestamptz)`,
        })
        .where(
          and(
            eq(opportunitySearchRun.id, runId),
            or(
              eq(opportunitySearchRun.state, "queued"),
              and(eq(opportunitySearchRun.state, "running"), lt(opportunitySearchRun.leaseExpiresAt, now)),
            ),
          ),
        )
        .returning()
      return row ? toRun(row) : null
    },

    async checkpoint(runId, checkpoint) {
      const rows = await db
        .update(opportunitySearchRun)
        .set({
          cursor: checkpoint.cursor,
          counters: checkpoint.counters,
          activeMs: checkpoint.activeMs,
          leaseExpiresAt: checkpoint.leaseExpiresAt,
          ...(checkpoint.plan ? { plan: checkpoint.plan } : {}),
          ...(checkpoint.inputFingerprint ? { inputFingerprint: checkpoint.inputFingerprint } : {}),
        })
        .where(and(eq(opportunitySearchRun.id, runId), eq(opportunitySearchRun.state, "running")))
        .returning({ id: opportunitySearchRun.id })
      return rows.length > 0
    },

    async finishRun(runId, completion) {
      await db
        .update(opportunitySearchRun)
        .set({ ...completion, leaseExpiresAt: null })
        .where(eq(opportunitySearchRun.id, runId))
    },

    async transitionRun(runId, userId, from, to) {
      const [row] = await db
        .update(opportunitySearchRun)
        .set({ state: to, ...(to === "cancelled" ? { completedAt: new Date(), leaseExpiresAt: null } : {}) })
        .where(and(eq(opportunitySearchRun.id, runId), eq(opportunitySearchRun.userId, userId), inArray(opportunitySearchRun.state, [...from])))
        .returning()
      return row ? toRun(row) : null
    },

    async getRun(runId) {
      const [row] = await db.select().from(opportunitySearchRun).where(eq(opportunitySearchRun.id, runId)).limit(1)
      return row ? toRun(row) : null
    },

    async getRunForUser(userId, runId) {
      const [row] = await db
        .select()
        .from(opportunitySearchRun)
        .where(and(eq(opportunitySearchRun.id, runId), eq(opportunitySearchRun.userId, userId)))
        .limit(1)
      return row ? toRun(row) : null
    },

    async listRuns(userId, limit) {
      const rows = await db
        .select()
        .from(opportunitySearchRun)
        .where(eq(opportunitySearchRun.userId, userId))
        .orderBy(desc(opportunitySearchRun.sequence))
        .limit(limit)
      return rows.map(toRun)
    },

    async lastCompletedRun(userId) {
      const [row] = await db
        .select()
        .from(opportunitySearchRun)
        .where(and(eq(opportunitySearchRun.userId, userId), inArray(opportunitySearchRun.state, ["completed", "partial"])))
        .orderBy(desc(opportunitySearchRun.sequence))
        .limit(1)
      return row ? toRun(row) : null
    },

    async countRunsSince(userId, since, triggers) {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(opportunitySearchRun)
        .where(
          and(
            eq(opportunitySearchRun.userId, userId),
            gte(opportunitySearchRun.createdAt, since),
            inArray(opportunitySearchRun.trigger, [...triggers]),
          ),
        )
      return row?.count ?? 0
    },

    async reapExpiredLeases(now) {
      const rows = await db
        .update(opportunitySearchRun)
        .set({ state: "partial", failure: "interrupted", completedAt: now, leaseExpiresAt: null })
        .where(and(eq(opportunitySearchRun.state, "running"), lt(opportunitySearchRun.leaseExpiresAt, now)))
        .returning()
      return rows.map(toRun)
    },

    async getEvaluations(userId, opportunityIds) {
      if (opportunityIds.length === 0) return []
      const rows = await db
        .select()
        .from(opportunityMatch)
        .where(and(eq(opportunityMatch.userId, userId), inArray(opportunityMatch.opportunityId, [...opportunityIds])))
      return rows.map(toEvaluation)
    },

    async upsertEvaluations(evaluations) {
      if (evaluations.length === 0) return 0
      const rows = await db
        .insert(opportunityMatch)
        .values(
          evaluations.map((stored) => ({
            userId: stored.userId,
            opportunityId: stored.opportunityId,
            opportunityVersion: stored.opportunityVersion,
            inputFingerprint: stored.inputFingerprint,
            evaluationVersion: stored.evaluation.evaluationVersion,
            outcome: stored.outcome,
            score: stored.score,
            confidence: stored.evaluation.confidence,
            evaluation: stored.evaluation,
            title: stored.facets.title,
            organization: stored.facets.organization,
            organizationKey: stored.facets.organizationKey,
            workplaceMode: stored.facets.workplaceMode,
            countryCodes: [...stored.facets.countryCodes],
            publishedAt: stored.facets.publishedAt,
            runId: stored.runId,
            firstMatchedAt: stored.firstMatchedAt,
            evaluatedAt: stored.evaluatedAt,
          })),
        )
        .onConflictDoUpdate({
          target: [opportunityMatch.userId, opportunityMatch.opportunityId],
          set: {
            opportunityVersion: sql`excluded.opportunity_version`,
            inputFingerprint: sql`excluded.input_fingerprint`,
            evaluationVersion: sql`excluded.evaluation_version`,
            outcome: sql`excluded.outcome`,
            score: sql`excluded.score`,
            confidence: sql`excluded.confidence`,
            evaluation: sql`excluded.evaluation`,
            title: sql`excluded.title`,
            organization: sql`excluded.organization`,
            organizationKey: sql`excluded.organization_key`,
            workplaceMode: sql`excluded.workplace_mode`,
            countryCodes: sql`excluded.country_codes`,
            publishedAt: sql`excluded.published_at`,
            runId: sql`excluded.run_id`,
            evaluatedAt: sql`excluded.evaluated_at`,
          },
        })
        .returning({ id: opportunityMatch.opportunityId })
      return rows.length
    },

    async getStates(userId, opportunityIds) {
      if (opportunityIds.length === 0) return []
      const rows = await db
        .select()
        .from(opportunityUserState)
        .where(and(eq(opportunityUserState.userId, userId), inArray(opportunityUserState.opportunityId, [...opportunityIds])))
      return rows.map(toState)
    },

    async setState(record, at) {
      await db
        .insert(opportunityUserState)
        .values({ ...record, updatedAt: at })
        .onConflictDoUpdate({
          target: [opportunityUserState.userId, opportunityUserState.opportunityId],
          set: { state: record.state, interested: record.interested, dismissedVersion: record.dismissedVersion, updatedAt: at },
        })
    },

    async markPresented(userId, opportunityIds, at) {
      if (opportunityIds.length === 0) return 0
      const rows = await db
        .insert(opportunityUserState)
        .values(opportunityIds.map((opportunityId) => ({ userId, opportunityId, presentedAt: at, updatedAt: at })))
        .onConflictDoUpdate({
          target: [opportunityUserState.userId, opportunityUserState.opportunityId],
          set: { presentedAt: sql`coalesce(${opportunityUserState.presentedAt}, excluded.presented_at)` },
        })
        .returning({ id: opportunityUserState.opportunityId })
      return rows.length
    },

    async insertFeedback(feedback) {
      const [row] = await db
        .insert(opportunityFeedback)
        .values({ ...feedback, countryCodes: [...feedback.countryCodes] })
        .returning()
      return toFeedback(row)
    },

    async listFeedback(userId, opportunityId) {
      const rows = await db
        .select()
        .from(opportunityFeedback)
        .where(and(eq(opportunityFeedback.userId, userId), opportunityId ? eq(opportunityFeedback.opportunityId, opportunityId) : undefined))
        .orderBy(asc(opportunityFeedback.sequence))
      return rows.map(toFeedback)
    },

    async retractFeedback(userId, feedbackId, at) {
      const [row] = await db
        .update(opportunityFeedback)
        .set({ retractedAt: at })
        .where(and(eq(opportunityFeedback.id, feedbackId), eq(opportunityFeedback.userId, userId), isNull(opportunityFeedback.retractedAt)))
        .returning()
      return row ? toFeedback(row) : null
    },

    async getAnalysis(userId, cacheKey) {
      const [row] = await db
        .select()
        .from(opportunityMatchAnalysis)
        .where(and(eq(opportunityMatchAnalysis.userId, userId), eq(opportunityMatchAnalysis.cacheKey, cacheKey)))
        .limit(1)
      return row ? { analysis: row.analysis, inputTokens: row.inputTokens, outputTokens: row.outputTokens } : null
    },

    async saveAnalysis(userId, cacheKey, opportunityId, analysis) {
      await db
        .insert(opportunityMatchAnalysis)
        .values({ userId, cacheKey, opportunityId, ...analysis })
        .onConflictDoNothing({ target: [opportunityMatchAnalysis.userId, opportunityMatchAnalysis.cacheKey] })
    },

    async listMatches(userId, filter) {
      const limit = Math.min(Math.max(1, filter.limit), OPPORTUNITY_LIST_LIMITS.maxPageSize)
      const stateExpression = sql`coalesce(${opportunityUserState.state}, 'new')`
      const conditions: (SQL | undefined)[] = [
        eq(opportunityMatch.userId, userId),
        filter.outcomes.length > 0 ? inArray(opportunityMatch.outcome, [...filter.outcomes]) : undefined,
        filter.minimumScore > 0 ? gte(opportunityMatch.score, filter.minimumScore) : undefined,
        filter.workplaceModes.length > 0 ? inArray(opportunityMatch.workplaceMode, [...filter.workplaceModes]) : undefined,
        filter.countryCodes.length > 0 ? sql`${opportunityMatch.countryCodes} && ${textArray(filter.countryCodes)}` : undefined,
        filter.states.length > 0 ? sql`${stateExpression} in (${sql.join(filter.states.map((state) => sql`${state}`), sql`, `)})` : undefined,
        filter.onlyNew ? isNull(opportunityUserState.presentedAt) : undefined,
        filter.query
          ? or(ilike(opportunityMatch.title, `%${escapeLike(filter.query)}%`), ilike(opportunityMatch.organization, `%${escapeLike(filter.query)}%`))
          : undefined,
        filter.states.includes("dismissed")
          ? undefined
          : sql`not (${stateExpression} = 'dismissed' and coalesce(${opportunityUserState.dismissedVersion}, 0) >= ${opportunityMatch.opportunityVersion})`,
      ]
      const base = and(...conditions)
      const sortColumn =
        filter.sort === "recent"
          ? sql`extract(epoch from ${opportunityMatch.firstMatchedAt})`
          : sql`(${opportunityMatch.score} - case when ${opportunityMatch.outcome} = 'excluded' then ${PARTIAL_MATCH_RANK_OFFSET} else 0 end)`
      const cursor = decodeCursor(filter.cursor)
      const keyset = cursor
        ? sql`(${sortColumn}, ${opportunityMatch.opportunityId}) < (${cursor.value}, ${cursor.opportunityId}::uuid)`
        : undefined
      const rows = await db
        .select({ match: opportunityMatch, state: opportunityUserState, sortValue: sql<number>`${sortColumn}::float8` })
        .from(opportunityMatch)
        .leftJoin(
          opportunityUserState,
          and(eq(opportunityUserState.userId, opportunityMatch.userId), eq(opportunityUserState.opportunityId, opportunityMatch.opportunityId)),
        )
        .where(and(base, keyset))
        .orderBy(desc(sortColumn), desc(opportunityMatch.opportunityId))
        .limit(limit + 1)
      const [count] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(opportunityMatch)
        .leftJoin(
          opportunityUserState,
          and(eq(opportunityUserState.userId, opportunityMatch.userId), eq(opportunityUserState.opportunityId, opportunityMatch.opportunityId)),
        )
        .where(base)
      const page = rows.slice(0, limit)
      const last = page.at(-1)
      return {
        rows: page.map((row) => ({ evaluation: toEvaluation(row.match), state: row.state ? toState(row.state) : null })),
        nextCursor: rows.length > limit && last ? encodeCursor({ value: Number(last.sortValue), opportunityId: last.match.opportunityId }) : null,
        total: count?.total ?? 0,
      }
    },

    async statistics(userId) {
      const outcomes = await db
        .select({ outcome: opportunityMatch.outcome, count: sql<number>`count(*)::int` })
        .from(opportunityMatch)
        .where(eq(opportunityMatch.userId, userId))
        .groupBy(opportunityMatch.outcome)
      const states = await db
        .select({ state: opportunityUserState.state, count: sql<number>`count(*)::int` })
        .from(opportunityUserState)
        .where(eq(opportunityUserState.userId, userId))
        .groupBy(opportunityUserState.state)
      const [fresh] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(opportunityMatch)
        .leftJoin(
          opportunityUserState,
          and(eq(opportunityUserState.userId, opportunityMatch.userId), eq(opportunityUserState.opportunityId, opportunityMatch.opportunityId)),
        )
        .where(and(eq(opportunityMatch.userId, userId), inArray(opportunityMatch.outcome, ["eligible", "review"]), isNull(opportunityUserState.presentedAt)))
      const [feedback] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(opportunityFeedback)
        .where(and(eq(opportunityFeedback.userId, userId), isNull(opportunityFeedback.retractedAt)))
      const byOutcome = Object.fromEntries(MATCH_OUTCOMES.map((outcome) => [outcome, outcomes.find((row) => row.outcome === outcome)?.count ?? 0])) as Record<
        MatchOutcome,
        number
      >
      const byState = Object.fromEntries(OPPORTUNITY_USER_STATES.map((state) => [state, states.find((row) => row.state === state)?.count ?? 0])) as Record<
        OpportunityUserState,
        number
      >
      return {
        evaluated: Object.values(byOutcome).reduce((sum, value) => sum + value, 0),
        byOutcome,
        byState,
        newSincePresented: fresh?.count ?? 0,
        feedback: feedback?.count ?? 0,
      }
    },
  }
}
