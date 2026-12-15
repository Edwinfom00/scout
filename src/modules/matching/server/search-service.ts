import { createHash, randomUUID } from "node:crypto"
import type { DurableDispatcher } from "@/lib/trigger/durable-dispatch"
import type { ReservationOutcome } from "@/modules/budget/@types"
import type { GeographicTargetVersionRecord } from "@/modules/geography/@types"
import type {
  FeedbackSignal,
  MatchEvaluation,
  MatchProfile,
  MatchSubject,
  MatchingResult,
  SearchRunCounters,
  SearchRunFailure,
  SearchRunPlan,
  SearchRunRecord,
  SearchRunState,
  SearchRunTrigger,
  SemanticAnalysis,
  StoredEvaluation,
} from "@/modules/matching/@types"
import { MATCH_ANALYSIS_PROMPT_VERSION, MATCHING_TASK_IDS, SEARCH_RUN_POLICY } from "@/modules/matching/constants/matching"
import { evaluateOpportunity, needsSemanticReview } from "@/modules/matching/server/evaluate"
import { deriveFeedbackSignals } from "@/modules/matching/server/feedback-signals"
import { assistInputFor, groundAnalysis, type MatchAssistModel } from "@/modules/matching/server/match-assist"
import { buildMatchProfile, inputFingerprint } from "@/modules/matching/server/match-inputs"
import type { MatchingStore } from "@/modules/matching/server/matching-store"
import { searchTermsSchema } from "@/modules/matching/validators/search"
import type { PublishedOpportunity, PublishedPage } from "@/modules/opportunity-index/@types"
import { organizationKey } from "@/modules/opportunity-index/server/normalization/organization"
import type { ProfileVersionRecord } from "@/modules/professional-profile/@types"
import type { CareerObjectivesVersionRecord } from "@/modules/targeting/@types"

export type MatchInputs = {
  profile: ProfileVersionRecord
  objectives: CareerObjectivesVersionRecord
  geography: GeographicTargetVersionRecord
}

export type CandidateRequest = {
  afterSequence: number
  limit: number
  anyTerms: readonly string[]
  countryCodes: readonly string[]
  includeRemote: boolean
  excludedOrganizationKeys: readonly string[]
}

export type SearchEvent = { type: string; [key: string]: string | number | boolean | null }

export type SearchServiceOptions = {
  store: MatchingStore
  loadInputs: (userId: string) => Promise<MatchInputs | null>
  isAgentReady: (userId: string) => Promise<boolean>
  candidates: (request: CandidateRequest, now: Date) => Promise<PublishedPage>
  refreshSources: (correlationId: string) => Promise<{ due: number; dispatched: number; fresh: number }>
  budget: {
    reserve(userId: string, workId: string, seconds: number): Promise<ReservationOutcome>
    settle(workId: string, activeMs: number): Promise<number>
    release(workId: string): Promise<void>
  }
  assist: { model: MatchAssistModel; allowed: (userId: string) => Promise<boolean>; callsPerRun: number } | null
  dispatcher: DurableDispatcher
  clock?: () => Date
  onEvent?: (event: SearchEvent) => void
  policy?: Partial<Record<keyof typeof SEARCH_RUN_POLICY, number>>
}

const TERMINAL_STATES: readonly SearchRunState[] = ["completed", "partial", "failed", "cancelled", "budget_paused"]

const AUTONOMOUS_TRIGGERS: readonly SearchRunTrigger[] = ["scheduled", "follow_up"]

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex")
}

function emptyCounters(): SearchRunCounters {
  return {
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
}

function countOutcome(counters: SearchRunCounters, outcome: MatchEvaluation["outcome"]) {
  counters[outcome] += 1
}

export function searchTerms(profile: MatchProfile, userTerms: readonly string[]): string[] {
  const titles = profile.objectives.roles.flatMap((role) => [role.title, ...role.alternativeTitles])
  return [...new Set([...titles, ...userTerms].map((term) => term.trim()).filter(Boolean))]
}

export function geographicScope(profile: MatchProfile) {
  const target = profile.geography
  const codes = new Set<string>()
  for (const location of target.includes) if (location.place.countryCode) codes.add(location.place.countryCode)
  for (const code of target.remote?.eligibleCountries ?? []) codes.add(code)
  const relocation = target.relocation
  const anyRelocation = (relocation.stance === "willing" || relocation.stance === "discuss") && relocation.countries.length === 0
  if (relocation.stance === "willing" || relocation.stance === "discuss") for (const code of relocation.countries) codes.add(code)
  return {
    countryCodes: anyRelocation ? [] : [...codes].sort(),
    includeRemote: target.workArrangements.includes("remote"),
  }
}

export function facetsOf(opportunity: PublishedOpportunity): StoredEvaluation["facets"] {
  return {
    title: opportunity.facts.title,
    organization: opportunity.facts.organization,
    organizationKey: opportunity.facts.organizationKey,
    workplaceMode: opportunity.facts.workplaceMode,
    countryCodes: opportunity.facts.countryCodes,
    publishedAt: opportunity.facts.publishedAt,
  }
}

export function createSearchService({
  store,
  loadInputs,
  isAgentReady,
  candidates,
  refreshSources,
  budget,
  assist,
  dispatcher,
  clock = () => new Date(),
  onEvent = () => undefined,
  policy: policyOverrides = {},
}: SearchServiceOptions) {
  const policy = { ...SEARCH_RUN_POLICY, ...policyOverrides }

  function emit(event: SearchEvent) {
    try {
      onEvent(event)
    } catch {
      return
    }
  }

  async function dispatchRun(run: SearchRunRecord, delayUntil?: Date): Promise<boolean> {
    const outcome = await dispatcher.dispatch({
      taskId: MATCHING_TASK_IDS.runSearch,
      payload: { runId: run.id },
      workKey: run.workKey,
      concurrencyKey: `user:${run.userId}`,
      delayUntil,
    })
    if (!outcome.ok) {
      await store.finishRun(run.id, {
        state: "failed",
        failure: "dispatch_failed",
        counters: run.counters,
        activeMs: 0,
        chargedSeconds: 0,
        completedAt: clock(),
      })
      emit({ type: "matching.search.dispatch_failed", runId: run.id, reason: outcome.reason })
      return false
    }
    await store.attachTriggerRun(run.id, outcome.runId)
    return true
  }

  async function createAndDispatch(input: {
    userId: string
    trigger: SearchRunTrigger
    terms: readonly string[]
    parentRunId: string | null
    workKey: string
    correlationId: string
    delayUntil?: Date
  }): Promise<MatchingResult<SearchRunRecord>> {
    const { run, created } = await store.createRun({
      userId: input.userId,
      trigger: input.trigger,
      workKey: input.workKey,
      correlationId: input.correlationId,
      terms: input.terms,
      parentRunId: input.parentRunId,
    })
    if (!created) return { ok: true, value: run }
    if (!(await dispatchRun(run, input.delayUntil))) return { ok: false, error: "dispatch_failed" }
    return { ok: true, value: { ...run, triggerRunId: run.triggerRunId } }
  }

  async function requestSearch(subject: MatchSubject, input: unknown): Promise<MatchingResult<SearchRunRecord>> {
    const parsed = searchTermsSchema.safeParse(input ?? {})
    if (!parsed.success) return { ok: false, error: "invalid_input" }
    const now = clock()
    try {
      if ((await loadInputs(subject.userId)) === null) return { ok: false, error: "inputs_missing" }
      const recent = await store.countRunsSince(subject.userId, new Date(now.getTime() - 3_600_000), ["manual", "resumed"])
      if (recent >= policy.maxRunsPerUserPerHour) return { ok: false, error: "rate_limited" }
    } catch {
      return { ok: false, error: "store_unavailable" }
    }
    const correlationId = randomUUID()
    return createAndDispatch({
      userId: subject.userId,
      trigger: "manual",
      terms: parsed.data.terms,
      parentRunId: null,
      workKey: `search:${subject.userId}:manual:${correlationId}`,
      correlationId,
    })
  }

  async function resumeSearch(subject: MatchSubject, runId: string): Promise<MatchingResult<SearchRunRecord>> {
    const parent = await store.getRunForUser(subject.userId, runId)
    if (parent === null) return { ok: false, error: "not_found" }
    const resumable = parent.state === "partial" || parent.state === "budget_paused" || (parent.state === "failed" && parent.failure === "interrupted")
    if (!resumable) return { ok: false, error: "not_resumable" }
    return createAndDispatch({
      userId: subject.userId,
      trigger: "resumed",
      terms: parent.terms,
      parentRunId: parent.id,
      workKey: `search:${subject.userId}:resume:${parent.id}:${parent.attempts}`,
      correlationId: parent.correlationId,
    })
  }

  async function cancelSearch(subject: MatchSubject, runId: string): Promise<MatchingResult<SearchRunRecord>> {
    const cancelled = await store.transitionRun(runId, subject.userId, ["queued", "running"], "cancelled")
    if (cancelled === null) {
      const existing = await store.getRunForUser(subject.userId, runId)
      return existing === null ? { ok: false, error: "not_found" } : { ok: false, error: "not_cancellable" }
    }
    if (cancelled.triggerRunId) await dispatcher.cancel(cancelled.triggerRunId)
    await budget.release(cancelled.id)
    emit({ type: "matching.search.cancelled", runId })
    return { ok: true, value: cancelled }
  }

  async function semanticFor(
    profile: MatchProfile,
    opportunity: PublishedOpportunity,
    fingerprint: string,
    counters: SearchRunCounters,
  ): Promise<SemanticAnalysis | null> {
    if (assist === null) return null
    const cacheKey = sha256([opportunity.opportunityId, opportunity.version, fingerprint, MATCH_ANALYSIS_PROMPT_VERSION, assist.model.modelKey].join("::"))
    const cached = await store.getAnalysis(profile.userId, cacheKey)
    if (cached !== null) {
      counters.aiCacheHits += 1
      return cached.analysis
    }
    const input = assistInputFor(profile, opportunity)
    counters.aiCalls += 1
    try {
      const { output, usage } = await assist.model.analyze(input)
      counters.aiInputTokens += usage.inputTokens ?? 0
      counters.aiOutputTokens += usage.outputTokens ?? 0
      const analysis = groundAnalysis(output, input, assist.model.modelKey)
      await store.saveAnalysis(profile.userId, cacheKey, opportunity.opportunityId, {
        analysis,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        promptVersion: MATCH_ANALYSIS_PROMPT_VERSION,
        modelKey: assist.model.modelKey,
      })
      return analysis
    } catch {
      emit({ type: "matching.assist.failed", opportunityId: opportunity.opportunityId })
      return null
    }
  }

  async function finish(
    run: SearchRunRecord,
    state: Exclude<SearchRunState, "running" | "queued">,
    failure: SearchRunFailure | null,
    counters: SearchRunCounters,
    startedAt: number,
    autonomous: boolean,
  ) {
    const activeMs = run.activeMs + (clock().getTime() - startedAt)
    const chargedSeconds = autonomous ? await budget.settle(run.id, activeMs) : 0
    await store.finishRun(run.id, { state, failure, counters, activeMs, chargedSeconds, completedAt: clock() })
    emit({
      type: `matching.search.${state}`,
      runId: run.id,
      trigger: run.trigger,
      failure,
      evaluated: counters.evaluated,
      reused: counters.reused,
      newMatches: counters.newMatches,
      aiCalls: counters.aiCalls,
      activeMs,
      chargedSeconds,
    })
    return { ...run, state, failure, counters, activeMs, chargedSeconds }
  }

  async function saveProgress(run: SearchRunRecord, cursor: number, counters: SearchRunCounters, startedAt: number) {
    return store.checkpoint(run.id, {
      cursor,
      counters,
      activeMs: run.activeMs + (clock().getTime() - startedAt),
      leaseExpiresAt: new Date(clock().getTime() + policy.runLeaseMinutes * 60_000),
    })
  }

  async function stopRun(run: SearchRunRecord) {
    emit({ type: "matching.search.stopped", runId: run.id })
    const current = await store.getRun(run.id)
    await budget.release(run.id)
    return current ?? run
  }

  async function runSearch(runId: string): Promise<SearchRunRecord> {
    const start = clock()
    const claimed = await store.claimRun(runId, start, new Date(start.getTime() + policy.runLeaseMinutes * 60_000))
    if (claimed === null) {
      const existing = await store.getRun(runId)
      if (existing === null) throw new Error("Search run not found")
      return existing
    }
    const startedAt = start.getTime()
    const counters = { ...emptyCounters(), ...claimed.counters }
    const autonomous = AUTONOMOUS_TRIGGERS.includes(claimed.trigger)

    let inputs: MatchInputs | null
    try {
      inputs = await loadInputs(claimed.userId)
    } catch {
      return finish(claimed, "failed", "store_unavailable", counters, startedAt, false)
    }
    if (inputs === null) return finish(claimed, "failed", "inputs_missing", counters, startedAt, false)
    if (autonomous && !(await isAgentReady(claimed.userId))) return finish(claimed, "failed", "agent_not_active", counters, startedAt, false)

    let reservedSeconds = Number.POSITIVE_INFINITY
    if (autonomous) {
      const reservation = await budget.reserve(claimed.userId, claimed.id, policy.estimatedAutonomousSeconds)
      if (!reservation.ok) {
        await store.finishRun(claimed.id, {
          state: "budget_paused",
          failure: "budget_exhausted",
          counters,
          activeMs: claimed.activeMs,
          chargedSeconds: 0,
          completedAt: clock(),
        })
        emit({ type: "matching.search.budget_paused", runId: claimed.id, remainingSeconds: reservation.summary.remainingSeconds })
        return { ...claimed, state: "budget_paused", failure: "budget_exhausted" }
      }
      reservedSeconds = reservation.record.reservedSeconds
    }

    const now = clock()
    const profile = buildMatchProfile(inputs.profile, inputs.objectives, inputs.geography, now)
    const feedback = await store.listFeedback(claimed.userId)
    const signals: FeedbackSignal[] = deriveFeedbackSignals(feedback)
    const fingerprint = inputFingerprint(profile, signals)
    const previous = await store.lastCompletedRun(claimed.userId)
    const parent = claimed.parentRunId ? await store.getRun(claimed.parentRunId) : null
    const scope = geographicScope(profile)
    const terms = searchTerms(profile, claimed.terms)
    const plan: SearchRunPlan = {
      inputFingerprint: fingerprint,
      terms,
      userTerms: claimed.terms,
      countryCodes: scope.countryCodes,
      includeRemote: scope.includeRemote,
      excludedOrganizationKeys: profile.objectives.exclusions.organizations.map(organizationKey).filter(Boolean),
      previousRunId: previous?.id ?? null,
      previousCompletedAt: previous?.completedAt?.toISOString() ?? null,
      inputsChangedSinceLastRun: previous !== null && previous.inputFingerprint !== fingerprint,
      dismissedCount: feedback.filter((record) => record.retractedAt === null && ["dismissed", "not_interested", "not_relevant"].includes(record.kind)).length,
      savedCount: feedback.filter((record) => record.retractedAt === null && record.kind === "saved").length,
    }

    if (claimed.trigger !== "follow_up" && claimed.attempts === 1) {
      try {
        const refreshed = await refreshSources(claimed.correlationId)
        counters.sourcesDue = refreshed.due
        counters.sourcesDispatched = refreshed.dispatched
        counters.sourcesFresh = refreshed.fresh
      } catch {
        emit({ type: "matching.search.refresh_failed", runId: claimed.id })
      }
      if (!(await saveProgress(claimed, claimed.cursor, counters, startedAt))) return stopRun(claimed)
    }

    let cursor = claimed.cursor
    if (cursor === 0 && parent !== null && parent.inputFingerprint === fingerprint) cursor = parent.cursor
    let processed = 0
    let stopState: { state: Exclude<SearchRunState, "running" | "queued">; failure: SearchRunFailure | null } = { state: "completed", failure: null }
    const evaluatedThisRun: { opportunity: PublishedOpportunity; stored: StoredEvaluation }[] = []

    for (;;) {
      if (processed >= policy.maxCandidatesPerRun) {
        stopState = { state: "partial", failure: "candidate_limit_reached" }
        break
      }
      if (autonomous && clock().getTime() - startedAt >= reservedSeconds * 1000) {
        stopState = { state: "budget_paused", failure: "budget_exhausted" }
        break
      }
      const page = await candidates(
        {
          afterSequence: cursor,
          limit: policy.candidatePageSize,
          anyTerms: terms,
          countryCodes: plan.countryCodes,
          includeRemote: plan.includeRemote,
          excludedOrganizationKeys: plan.excludedOrganizationKeys,
        },
        clock(),
      )
      if (page.items.length === 0) break
      const existing = new Map((await store.getEvaluations(claimed.userId, page.items.map((item) => item.opportunityId))).map((stored) => [stored.opportunityId, stored]))
      const batch: StoredEvaluation[] = []
      const evaluatedAt = clock()
      for (const opportunity of page.items) {
        counters.candidates += 1
        processed += 1
        const prior = existing.get(opportunity.opportunityId)
        if (prior && prior.inputFingerprint === fingerprint && prior.opportunityVersion === opportunity.version) {
          counters.reused += 1
          countOutcome(counters, prior.outcome)
          continue
        }
        const evaluation = evaluateOpportunity(profile, opportunity, signals, evaluatedAt)
        countOutcome(counters, evaluation.outcome)
        counters.evaluated += 1
        if (!prior && evaluation.outcome !== "excluded") counters.newMatches += 1
        const stored: StoredEvaluation = {
          userId: claimed.userId,
          opportunityId: opportunity.opportunityId,
          opportunityVersion: opportunity.version,
          facets: facetsOf(opportunity),
          inputFingerprint: fingerprint,
          evaluation,
          outcome: evaluation.outcome,
          score: evaluation.score,
          runId: claimed.id,
          firstMatchedAt: prior?.firstMatchedAt ?? evaluatedAt,
          evaluatedAt,
        }
        batch.push(stored)
        evaluatedThisRun.push({ opportunity, stored })
      }
      await store.upsertEvaluations(batch)
      cursor = page.items[page.items.length - 1].sequence
      const alive = await store.checkpoint(claimed.id, {
        cursor,
        counters,
        plan,
        inputFingerprint: fingerprint,
        activeMs: claimed.activeMs + (clock().getTime() - startedAt),
        leaseExpiresAt: new Date(clock().getTime() + policy.runLeaseMinutes * 60_000),
      })
      if (!alive) return stopRun(claimed)
      if (page.nextSequence === null) break
    }

    if (assist !== null && assist.callsPerRun > 0 && stopState.state === "completed" && (await assist.allowed(claimed.userId))) {
      const ambiguous = evaluatedThisRun
        .filter((entry) => needsSemanticReview(entry.stored.evaluation))
        .sort((a, b) => b.stored.score - a.stored.score)
        .slice(0, assist.callsPerRun)
      const enriched: StoredEvaluation[] = []
      for (const entry of ambiguous) {
        const semantic = await semanticFor(profile, entry.opportunity, fingerprint, counters)
        if (semantic !== null) {
          const evaluation = evaluateOpportunity(profile, entry.opportunity, signals, entry.stored.evaluatedAt, semantic)
          enriched.push({ ...entry.stored, evaluation, outcome: evaluation.outcome, score: evaluation.score })
        }
        if (!(await saveProgress(claimed, cursor, counters, startedAt))) {
          await store.upsertEvaluations(enriched)
          return stopRun(claimed)
        }
      }
      await store.upsertEvaluations(enriched)
    }

    const finished = await finish(claimed, stopState.state, stopState.failure, counters, startedAt, autonomous)
    if (claimed.trigger === "manual" && counters.sourcesDispatched > 0) {
      await createAndDispatch({
        userId: claimed.userId,
        trigger: "follow_up",
        terms: claimed.terms,
        parentRunId: claimed.id,
        workKey: `search:${claimed.userId}:follow-up:${claimed.id}`,
        correlationId: claimed.correlationId,
        delayUntil: new Date(clock().getTime() + policy.followUpDelayMinutes * 60_000),
      })
    }
    return finished
  }

  async function failInterruptedSearch(runId: string): Promise<void> {
    const run = await store.getRun(runId)
    if (run === null || TERMINAL_STATES.includes(run.state)) return
    await store.finishRun(run.id, {
      state: "failed",
      failure: "interrupted",
      counters: run.counters,
      activeMs: run.activeMs,
      chargedSeconds: 0,
      completedAt: clock(),
    })
    await budget.release(run.id)
    emit({ type: "matching.search.failed", runId, failure: "interrupted" })
  }

  async function reap(): Promise<number> {
    const reaped = await store.reapExpiredLeases(clock())
    for (const run of reaped) await budget.release(run.id)
    return reaped.length
  }

  async function scheduleSearches(userIds: readonly string[], now = clock()): Promise<{ dispatched: number; skipped: number }> {
    let dispatched = 0
    let skipped = 0
    const window = Math.floor(now.getTime() / (policy.scheduledIntervalHours * 3_600_000))
    for (const userId of userIds) {
      const last = await store.lastCompletedRun(userId)
      if (last?.completedAt && now.getTime() - last.completedAt.getTime() < policy.scheduledIntervalHours * 3_600_000) {
        skipped += 1
        continue
      }
      const result = await createAndDispatch({
        userId,
        trigger: "scheduled",
        terms: [],
        parentRunId: null,
        workKey: `search:${userId}:scheduled:${window}`,
        correlationId: `scheduled:${window}`,
      })
      if (result.ok) dispatched += 1
      else skipped += 1
    }
    return { dispatched, skipped }
  }

  async function previewPlan(subject: MatchSubject): Promise<MatchingResult<SearchRunPlan & { learnedSignals: readonly FeedbackSignal[] }>> {
    const inputs = await loadInputs(subject.userId)
    if (inputs === null) return { ok: false, error: "inputs_missing" }
    const profile = buildMatchProfile(inputs.profile, inputs.objectives, inputs.geography, clock())
    const feedback = await store.listFeedback(subject.userId)
    const signals = deriveFeedbackSignals(feedback)
    const fingerprint = inputFingerprint(profile, signals)
    const previous = await store.lastCompletedRun(subject.userId)
    const scope = geographicScope(profile)
    return {
      ok: true,
      value: {
        inputFingerprint: fingerprint,
        terms: searchTerms(profile, []),
        userTerms: [],
        countryCodes: scope.countryCodes,
        includeRemote: scope.includeRemote,
        excludedOrganizationKeys: profile.objectives.exclusions.organizations.map(organizationKey).filter(Boolean),
        previousRunId: previous?.id ?? null,
        previousCompletedAt: previous?.completedAt?.toISOString() ?? null,
        inputsChangedSinceLastRun: previous !== null && previous.inputFingerprint !== fingerprint,
        dismissedCount: feedback.filter((record) => record.retractedAt === null && ["dismissed", "not_interested", "not_relevant"].includes(record.kind)).length,
        savedCount: feedback.filter((record) => record.retractedAt === null && record.kind === "saved").length,
        learnedSignals: signals,
      },
    }
  }

  return { requestSearch, resumeSearch, cancelSearch, runSearch, failInterruptedSearch, reap, scheduleSearches, previewPlan }
}

export type SearchService = ReturnType<typeof createSearchService>
