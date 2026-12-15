import type {
  FeedbackRecord,
  OpportunityStateRecord,
  SearchRunRecord,
  StoredEvaluation,
} from "@/modules/matching/@types"
import { EMPTY_COUNTERS } from "@/modules/matching/server/drizzle-matching-store"
import type { MatchingStore, StoredAnalysis } from "@/modules/matching/server/matching-store"

export type MemoryMatchingStore = MatchingStore & {
  runs: Map<string, SearchRunRecord>
  evaluations: Map<string, StoredEvaluation>
  states: Map<string, OpportunityStateRecord>
  feedback: FeedbackRecord[]
  analyses: Map<string, StoredAnalysis>
}

const key = (userId: string, opportunityId: string) => `${userId}:${opportunityId}`

export function createMemoryMatchingStore(clock: () => Date = () => new Date()): MemoryMatchingStore {
  const runs = new Map<string, SearchRunRecord>()
  const evaluations = new Map<string, StoredEvaluation>()
  const states = new Map<string, OpportunityStateRecord>()
  const feedback: FeedbackRecord[] = []
  const analyses = new Map<string, StoredAnalysis>()
  let sequence = 0

  return {
    runs,
    evaluations,
    states,
    feedback,
    analyses,
    async createRun(run) {
      const existing = [...runs.values()].find((candidate) => candidate.workKey === run.workKey)
      if (existing) return { run: existing, created: false }
      sequence += 1
      const record: SearchRunRecord = {
        ...run,
        id: `00000000-0000-4000-a000-${String(sequence).padStart(12, "0")}`,
        sequence,
        state: "queued",
        triggerRunId: null,
        attempts: 0,
        inputFingerprint: null,
        plan: null,
        cursor: 0,
        counters: { ...EMPTY_COUNTERS },
        failure: null,
        activeMs: 0,
        chargedSeconds: 0,
        leaseExpiresAt: null,
        createdAt: clock(),
        startedAt: null,
        completedAt: null,
      }
      runs.set(record.id, record)
      return { run: { ...record }, created: true }
    },
    async attachTriggerRun(runId, triggerRunId) {
      const run = runs.get(runId)
      if (run) run.triggerRunId = triggerRunId
    },
    async claimRun(runId, now, leaseUntil) {
      const run = runs.get(runId)
      if (!run) return null
      const claimable = run.state === "queued" || (run.state === "running" && run.leaseExpiresAt !== null && run.leaseExpiresAt < now)
      if (!claimable) return null
      Object.assign(run, { state: "running", attempts: run.attempts + 1, leaseExpiresAt: leaseUntil, startedAt: run.startedAt ?? now })
      return { ...run }
    },
    async checkpoint(runId, checkpoint) {
      const run = runs.get(runId)
      if (!run || run.state !== "running") return false
      Object.assign(run, checkpoint)
      return true
    },
    async finishRun(runId, completion) {
      const run = runs.get(runId)
      if (run) Object.assign(run, completion, { leaseExpiresAt: null })
    },
    async transitionRun(runId, userId, from, to) {
      const run = runs.get(runId)
      if (!run || run.userId !== userId || !from.includes(run.state)) return null
      run.state = to
      return { ...run }
    },
    async getRun(runId) {
      const run = runs.get(runId)
      return run ? { ...run } : null
    },
    async getRunForUser(userId, runId) {
      const run = runs.get(runId)
      return run && run.userId === userId ? { ...run } : null
    },
    async listRuns(userId, limit) {
      return [...runs.values()].filter((run) => run.userId === userId).sort((a, b) => b.sequence - a.sequence).slice(0, limit)
    },
    async lastCompletedRun(userId) {
      return [...runs.values()].filter((run) => run.userId === userId && (run.state === "completed" || run.state === "partial")).sort((a, b) => b.sequence - a.sequence)[0] ?? null
    },
    async countRunsSince(userId, since, triggers) {
      return [...runs.values()].filter((run) => run.userId === userId && run.createdAt >= since && triggers.includes(run.trigger)).length
    },
    async reapExpiredLeases(now) {
      const reaped: SearchRunRecord[] = []
      for (const run of runs.values()) {
        if (run.state === "running" && run.leaseExpiresAt !== null && run.leaseExpiresAt < now) {
          Object.assign(run, { state: "partial", failure: "interrupted", completedAt: now, leaseExpiresAt: null })
          reaped.push({ ...run })
        }
      }
      return reaped
    },
    async getEvaluations(userId, opportunityIds) {
      return opportunityIds.flatMap((id) => {
        const stored = evaluations.get(key(userId, id))
        return stored ? [stored] : []
      })
    },
    async upsertEvaluations(rows) {
      for (const row of rows) {
        const prior = evaluations.get(key(row.userId, row.opportunityId))
        evaluations.set(key(row.userId, row.opportunityId), { ...row, firstMatchedAt: prior?.firstMatchedAt ?? row.firstMatchedAt })
      }
      return rows.length
    },
    async getStates(userId, opportunityIds) {
      return opportunityIds.flatMap((id) => {
        const state = states.get(key(userId, id))
        return state ? [state] : []
      })
    },
    async setState(record, at) {
      const prior = states.get(key(record.userId, record.opportunityId))
      states.set(key(record.userId, record.opportunityId), { ...record, presentedAt: prior?.presentedAt ?? null, updatedAt: at })
    },
    async markPresented(userId, opportunityIds, at) {
      for (const opportunityId of opportunityIds) {
        const prior = states.get(key(userId, opportunityId))
        states.set(key(userId, opportunityId), {
          userId,
          opportunityId,
          state: prior?.state ?? "new",
          interested: prior?.interested ?? false,
          dismissedVersion: prior?.dismissedVersion ?? null,
          presentedAt: prior?.presentedAt ?? at,
          updatedAt: at,
        })
      }
      return opportunityIds.length
    },
    async insertFeedback(input) {
      const record: FeedbackRecord = {
        ...input,
        id: `00000000-0000-4000-b000-${String(feedback.length + 1).padStart(12, "0")}`,
        createdAt: new Date(Date.now() + feedback.length),
        retractedAt: null,
      }
      feedback.push(record)
      return record
    },
    async listFeedback(userId, opportunityId) {
      return feedback.filter((record) => record.userId === userId && (!opportunityId || record.opportunityId === opportunityId))
    },
    async retractFeedback(userId, feedbackId, at) {
      const record = feedback.find((candidate) => candidate.id === feedbackId && candidate.userId === userId && candidate.retractedAt === null)
      if (!record) return null
      record.retractedAt = at
      return record
    },
    async getAnalysis(userId, cacheKey) {
      return analyses.get(key(userId, cacheKey)) ?? null
    },
    async saveAnalysis(userId, cacheKey, _opportunityId, analysis) {
      if (!analyses.has(key(userId, cacheKey))) analyses.set(key(userId, cacheKey), analysis)
    },
    async listMatches(userId, filter) {
      const rows = [...evaluations.values()]
        .filter((stored) => stored.userId === userId && (filter.outcomes.length === 0 || filter.outcomes.includes(stored.outcome)))
        .map((evaluation) => ({ evaluation, state: states.get(key(userId, evaluation.opportunityId)) ?? null }))
        .filter((row) => !(row.state?.state === "dismissed" && (row.state.dismissedVersion ?? 0) >= row.evaluation.opportunityVersion))
        .sort((a, b) => Number(a.evaluation.outcome === "excluded") - Number(b.evaluation.outcome === "excluded") || b.evaluation.score - a.evaluation.score)
      return { rows: rows.slice(0, filter.limit), nextCursor: null, total: rows.length }
    },
    async statistics(userId) {
      const own = [...evaluations.values()].filter((stored) => stored.userId === userId)
      const ownStates = [...states.values()].filter((state) => state.userId === userId)
      return {
        evaluated: own.length,
        byOutcome: {
          eligible: own.filter((stored) => stored.outcome === "eligible").length,
          review: own.filter((stored) => stored.outcome === "review").length,
          excluded: own.filter((stored) => stored.outcome === "excluded").length,
        },
        byState: {
          new: ownStates.filter((state) => state.state === "new").length,
          saved: ownStates.filter((state) => state.state === "saved").length,
          dismissed: ownStates.filter((state) => state.state === "dismissed").length,
          applied: ownStates.filter((state) => state.state === "applied").length,
        },
        newSincePresented: own.filter((stored) => !states.get(key(userId, stored.opportunityId))?.presentedAt).length,
        feedback: feedback.filter((record) => record.userId === userId && record.retractedAt === null).length,
      }
    },
  }
}
