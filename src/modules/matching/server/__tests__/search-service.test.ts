import { describe, expect, it } from "vitest"
import { createInMemoryDispatcher } from "@/lib/trigger/in-memory-dispatcher"
import { createBudgetService } from "@/modules/budget/server/budget-service"
import { createMemoryBudgetStore } from "@/modules/budget/server/__tests__/memory-budget-store"
import type { PublishedOpportunity } from "@/modules/opportunity-index/@types"
import { createAgentOperations } from "@/modules/matching/server/agent-operations"
import { createOpportunityService } from "@/modules/matching/server/opportunity-service"
import { createSearchService, type CandidateRequest, type SearchServiceOptions } from "@/modules/matching/server/search-service"
import { NOW, matchInputs, published } from "@/modules/matching/server/__tests__/fixtures"
import { createMemoryMatchingStore } from "@/modules/matching/server/__tests__/memory-matching-store"

const ALICE = "00000000-0000-4000-8000-00000000000a"
const BOB = "00000000-0000-4000-8000-00000000000b"
const alice = { userId: ALICE, sessionId: null }
const bob = { userId: BOB, sessionId: null }

type Setup = {
  inventory?: PublishedOpportunity[]
  ready?: boolean
  inputs?: boolean
  assist?: SearchServiceOptions["assist"]
  pageSize?: number
  usedSeconds?: number
}

async function setup(options: Setup = {}) {
  let now = NOW
  const clock = () => now
  const store = createMemoryMatchingStore(clock)
  const dispatcher = createInMemoryDispatcher()
  const budgetStore = createMemoryBudgetStore()
  const budget = createBudgetService({ store: budgetStore, clock })
  if (options.usedSeconds) {
    await budget.reserve(ALICE, "opportunity_search", "prior", options.usedSeconds)
    await budget.settle("opportunity_search", "prior", options.usedSeconds * 1000)
  }
  const inventory = options.inventory ?? [await published(), await published({ listingKey: "4002", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/4002", organization: "Acme Corp" })]
  const candidateCalls: CandidateRequest[] = []
  const events: string[] = []
  const service = createSearchService({
    store,
    loadInputs: async (userId) => (options.inputs === false ? null : matchInputs(userId)),
    isAgentReady: async () => options.ready ?? true,
    candidates: async (request) => {
      candidateCalls.push(request)
      const items = inventory.filter((item) => item.sequence > request.afterSequence).sort((a, b) => a.sequence - b.sequence).slice(0, request.limit)
      const remaining = inventory.filter((item) => item.sequence > (items.at(-1)?.sequence ?? Number.POSITIVE_INFINITY))
      return { items, nextSequence: remaining.length > 0 ? (items.at(-1)?.sequence ?? null) : null }
    },
    refreshSources: async () => ({ due: 2, dispatched: 1, fresh: 3 }),
    budget: {
      reserve: (userId, workId, seconds) => budget.reserve(userId, "opportunity_search", workId, seconds),
      settle: async (workId, activeMs) => (await budget.settle("opportunity_search", workId, activeMs))?.chargedSeconds ?? 0,
      release: (workId) => budget.release("opportunity_search", workId),
    },
    assist: options.assist ?? null,
    dispatcher,
    clock,
    onEvent: (event) => events.push(event.type),
    policy: { candidatePageSize: options.pageSize ?? 200 },
  })
  const opportunities = createOpportunityService({
    store,
    opportunities: {
      get: async (id) => inventory.find((item) => item.opportunityId === id) ?? null,
      getMany: async (ids) => inventory.filter((item) => ids.includes(item.opportunityId)),
    },
    indexStatistics: async () => ({ openOpportunities: inventory.length, closedOpportunities: 0, sourceRecords: inventory.length, linkedDuplicates: 0, byFreshness: { current: inventory.length, aging: 0, stale: 0, expired: 0 } }),
    usageSummary: (userId) => budget.summary(userId),
    clock,
  })
  return { store, dispatcher, service, opportunities, inventory, candidateCalls, events, budget, advance: (ms: number) => (now = new Date(now.getTime() + ms)) }
}

describe("search service", () => {
  it("requests, plans, evaluates, and persists a manual search with a follow-up for refreshed sources", async () => {
    const { service, store, dispatcher } = await setup()
    const requested = await service.requestSearch(alice, { terms: ["Design systems"] })
    if (!requested.ok) throw new Error(requested.error)
    expect(dispatcher.dispatched[0]).toMatchObject({ taskId: "matching.run-search", concurrencyKey: `user:${ALICE}` })
    const run = await service.runSearch(requested.value.id)
    expect(run).toMatchObject({ state: "completed", chargedSeconds: 0 })
    expect(run.counters).toMatchObject({ candidates: 2, evaluated: 2, reused: 0, eligible: 1, excluded: 1, newMatches: 1, sourcesDispatched: 1 })
    expect(store.runs.get(run.id)?.plan).toMatchObject({ terms: ["Product Designer", "UX Designer", "Design systems"], includeRemote: true, countryCodes: ["DE", "FR"], excludedOrganizationKeys: ["acme"] })
    expect(store.evaluations.size).toBe(2)
    expect(dispatcher.dispatched[1]).toMatchObject({ taskId: "matching.run-search", delayUntil: new Date(NOW.getTime() + 10 * 60_000) })
  })

  it("reuses previous evaluations when nothing changed and re-evaluates when an opportunity changes", async () => {
    const { service, inventory } = await setup()
    const first = await service.requestSearch(alice, {})
    if (!first.ok) throw new Error(first.error)
    await service.runSearch(first.value.id)
    const second = await service.requestSearch(alice, {})
    if (!second.ok) throw new Error(second.error)
    expect((await service.runSearch(second.value.id)).counters).toMatchObject({ evaluated: 0, reused: 2, newMatches: 0 })
    inventory[0] = { ...inventory[0], version: 2 }
    const third = await service.requestSearch(alice, {})
    if (!third.ok) throw new Error(third.error)
    expect((await service.runSearch(third.value.id)).counters).toMatchObject({ evaluated: 1, reused: 1 })
  })

  it("checkpoints each page and resumes a partial run from its cursor", async () => {
    const inventory = [await published({}, { sequence: 1 }), await published({ listingKey: "b" }, { sequence: 2 }), await published({ listingKey: "c" }, { sequence: 3 })]
    const { service, store, candidateCalls } = await setup({ inventory, pageSize: 1 })
    const requested = await service.requestSearch(alice, {})
    if (!requested.ok) throw new Error(requested.error)
    const run = store.runs.get(requested.value.id)
    if (!run) throw new Error("missing run")
    await service.runSearch(run.id)
    expect(candidateCalls.map((call) => call.afterSequence)).toEqual([0, 1, 2])
    store.runs.set(run.id, { ...store.runs.get(run.id)!, state: "partial", cursor: 2 })
    const resumed = await service.resumeSearch(alice, run.id)
    if (!resumed.ok) throw new Error(resumed.error)
    candidateCalls.length = 0
    const finished = await service.runSearch(resumed.value.id)
    expect(candidateCalls[0].afterSequence).toBe(2)
    expect(finished.counters).toMatchObject({ candidates: 1, reused: 1 })
  })

  it("is idempotent when the same run is delivered twice", async () => {
    const { service, store } = await setup()
    const requested = await service.requestSearch(alice, {})
    if (!requested.ok) throw new Error(requested.error)
    await service.runSearch(requested.value.id)
    const again = await service.runSearch(requested.value.id)
    expect(again.state).toBe("completed")
    expect(store.evaluations.size).toBe(2)
  })

  it("refuses to run without confirmed inputs and validates terms", async () => {
    const { service } = await setup({ inputs: false })
    expect(await service.requestSearch(alice, {})).toEqual({ ok: false, error: "inputs_missing" })
    const valid = await setup()
    expect(await valid.service.requestSearch(alice, { terms: ["x"] })).toEqual({ ok: false, error: "invalid_input" })
    expect(await valid.service.requestSearch(alice, { userId: BOB })).toEqual({ ok: false, error: "invalid_input" })
  })

  it("rate limits manual searches", async () => {
    const { service } = await setup()
    for (let index = 0; index < 6; index += 1) expect((await service.requestSearch(alice, {})).ok).toBe(true)
    expect(await service.requestSearch(alice, {})).toEqual({ ok: false, error: "rate_limited" })
  })

  it("charges scheduled searches to the weekly budget and pauses when it is exhausted", async () => {
    const { service, store, budget } = await setup()
    const scheduled = await service.scheduleSearches([ALICE])
    expect(scheduled).toEqual({ dispatched: 1, skipped: 0 })
    const run = [...store.runs.values()][0]
    const finished = await service.runSearch(run.id)
    expect(finished.state).toBe("completed")
    expect((await budget.summary(ALICE)).reservedSeconds).toBe(0)
    const exhausted = await setup({ usedSeconds: 18_000 - 60 })
    await exhausted.service.scheduleSearches([ALICE])
    const paused = await exhausted.service.runSearch([...exhausted.store.runs.values()][0].id)
    expect(paused).toMatchObject({ state: "budget_paused", failure: "budget_exhausted" })
    expect(exhausted.store.evaluations.size).toBe(0)
  })

  it("does not run autonomous searches for an agent that is not ready", async () => {
    const { service, store } = await setup({ ready: false })
    await service.scheduleSearches([ALICE])
    expect(await service.runSearch([...store.runs.values()][0].id)).toMatchObject({ state: "failed", failure: "agent_not_active" })
  })

  it("skips a scheduled search when the last run is recent", async () => {
    const { service } = await setup()
    const manual = await service.requestSearch(alice, {})
    if (!manual.ok) throw new Error(manual.error)
    await service.runSearch(manual.value.id)
    expect(await service.scheduleSearches([ALICE])).toEqual({ dispatched: 0, skipped: 1 })
  })

  it("cancels a queued run and stops a running one at the next checkpoint", async () => {
    const { service, store, dispatcher } = await setup()
    const requested = await service.requestSearch(alice, {})
    if (!requested.ok) throw new Error(requested.error)
    expect(await service.cancelSearch(bob, requested.value.id)).toEqual({ ok: false, error: "not_found" })
    expect((await service.cancelSearch(alice, requested.value.id)).ok).toBe(true)
    expect(dispatcher.cancelled).toHaveLength(1)
    expect(await service.cancelSearch(alice, requested.value.id)).toEqual({ ok: false, error: "not_cancellable" })
    expect((await service.runSearch(requested.value.id)).state).toBe("cancelled")
    expect(store.evaluations.size).toBe(0)
  })

  it("reaps runs whose worker disappeared so they can be resumed", async () => {
    const { service, store, advance } = await setup()
    const requested = await service.requestSearch(alice, {})
    if (!requested.ok) throw new Error(requested.error)
    await store.claimRun(requested.value.id, NOW, new Date(NOW.getTime() + 1000))
    advance(60_000)
    expect(await service.reap()).toBe(1)
    expect(store.runs.get(requested.value.id)).toMatchObject({ state: "partial", failure: "interrupted" })
    expect((await service.resumeSearch(alice, requested.value.id)).ok).toBe(true)
  })

  it("calls AI only for ambiguous candidates, within the per-run limit, and caches the result", async () => {
    const inventory = [
      await published({ title: "Experience Architect" }),
      await published({ listingKey: "e2", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/e2", title: "Interaction Specialist" }),
      await published({ listingKey: "e3", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/e3" }),
    ]
    let calls = 0
    const assist: SearchServiceOptions["assist"] = {
      callsPerRun: 1,
      allowed: async () => true,
      model: {
        modelKey: "deepseek-test",
        analyze: async () => {
          calls += 1
          return {
            output: { roleRelevance: 0.9, transferableSkills: ["Figma"], concerns: [], quotes: ["Own the end-to-end design of our merchant onboarding flows"] },
            usage: { inputTokens: 900, outputTokens: 80 },
          }
        },
      },
    }
    const { service, store } = await setup({ inventory, assist })
    const first = await service.requestSearch(alice, {})
    if (!first.ok) throw new Error(first.error)
    const run = await service.runSearch(first.value.id)
    expect(calls).toBe(1)
    expect(run.counters).toMatchObject({ aiCalls: 1, aiInputTokens: 900, aiOutputTokens: 80 })
    expect([...store.evaluations.values()].some((stored) => stored.evaluation.semantic !== null)).toBe(true)
    expect(store.analyses.size).toBe(1)
  })

  it("never calls AI when consent does not allow it", async () => {
    let calls = 0
    const assist: SearchServiceOptions["assist"] = {
      callsPerRun: 5,
      allowed: async () => false,
      model: { modelKey: "m", analyze: async () => ((calls += 1), { output: {}, usage: { inputTokens: 0, outputTokens: 0 } }) },
    }
    const { service } = await setup({ inventory: [await published({ title: "Experience Architect" })], assist })
    const requested = await service.requestSearch(alice, {})
    if (!requested.ok) throw new Error(requested.error)
    await service.runSearch(requested.value.id)
    expect(calls).toBe(0)
  })
})

describe("opportunity service and tenant isolation", () => {
  async function evaluatedFor(userId: string) {
    const context = await setup()
    const requested = await context.service.requestSearch({ userId, sessionId: null }, {})
    if (!requested.ok) throw new Error(requested.error)
    await context.service.runSearch(requested.value.id)
    return context
  }

  it("lists only the caller's evaluated opportunities as feed cards", async () => {
    const { opportunities } = await evaluatedFor(ALICE)
    const page = await opportunities.listOpportunities(alice, { outcomes: ["eligible", "review"] })
    if (!page.ok) throw new Error(page.error)
    expect(page.value.items).toHaveLength(1)
    expect(page.value.items[0].provenance[0].label).toBe("Northwind GmbH careers via Greenhouse")
    const other = await opportunities.listOpportunities(bob, {})
    expect(other.ok && other.value.items).toEqual([])
  })

  it("explains a match only to the user it was evaluated for", async () => {
    const { opportunities, inventory } = await evaluatedFor(ALICE)
    const detail = await opportunities.getOpportunity(alice, { opportunityId: inventory[0].opportunityId })
    expect(detail.ok && detail.value.evaluation.components.role.score).toBeGreaterThan(0)
    expect(await opportunities.getOpportunity(bob, { opportunityId: inventory[0].opportunityId })).toEqual({ ok: false, error: "not_found" })
    expect(await opportunities.getOpportunity(alice, { opportunityId: "not-a-uuid" })).toEqual({ ok: false, error: "invalid_input" })
  })

  it("records feedback, hides dismissed items until they change, and lets feedback be retracted", async () => {
    const { opportunities, inventory } = await evaluatedFor(ALICE)
    const target = inventory[0].opportunityId
    const dismissed = await opportunities.recordFeedback(alice, { opportunityId: target, kind: "dismissed" })
    if (!dismissed.ok) throw new Error(dismissed.error)
    expect(dismissed.value.state).toMatchObject({ state: "dismissed", dismissedVersion: 1 })
    const hidden = await opportunities.listOpportunities(alice, { outcomes: ["eligible", "review"] })
    expect(hidden.ok && hidden.value.items).toEqual([])
    const retracted = await opportunities.retractFeedback(alice, { feedbackId: dismissed.value.feedback.id })
    expect(retracted.ok && retracted.value.state.state).toBe("new")
    expect(await opportunities.retractFeedback(bob, { feedbackId: dismissed.value.feedback.id })).toEqual({ ok: false, error: "not_found" })
  })

  it("shows partial matches by default, after the real matches", async () => {
    const { opportunities } = await evaluatedFor(ALICE)
    const page = await opportunities.listOpportunities(alice, {})
    if (!page.ok) throw new Error(page.error)
    const outcomes = page.value.items.map((item) => item.match.outcome)
    expect(outcomes).toContain("excluded")
    expect(outcomes.slice(outcomes.indexOf("excluded")).every((outcome) => outcome === "excluded")).toBe(true)
  })

  it("marks only the caller's own opportunities as presented", async () => {
    const { opportunities, inventory } = await evaluatedFor(ALICE)
    expect(await opportunities.markPresented(bob, { opportunityIds: [inventory[0].opportunityId] })).toEqual({ ok: true, value: { marked: 0 } })
    expect(await opportunities.markPresented(alice, { opportunityIds: [inventory[0].opportunityId] })).toEqual({ ok: true, value: { marked: 1 } })
  })

  it("reports statistics including weekly autonomous usage", async () => {
    const { opportunities } = await evaluatedFor(ALICE)
    const stats = await opportunities.statistics(alice)
    expect(stats.ok && stats.value.user).toMatchObject({ evaluated: 2, eligible: 1, excluded: 1 })
    expect(stats.ok && stats.value.usage).toMatchObject({ ceilingSeconds: 18_000, remainingSeconds: 18_000 })
  })
})

describe("agent operations", () => {
  it("exposes a closed catalog whose inputs never carry a user identity", async () => {
    const { service, opportunities } = await setup()
    const operations = createAgentOperations(service, opportunities)
    expect(operations.map((operation) => operation.name)).toEqual([
      "plan_job_search",
      "start_discovery_run",
      "get_discovery_status",
      "resume_discovery_run",
      "list_new_opportunities",
      "explain_opportunity_match",
      "record_opportunity_feedback",
      "get_search_history",
      "get_learned_preferences",
      "get_discovery_statistics",
    ])
    for (const operation of operations) expect(operation.inputSchema.safeParse({ userId: BOB }).success).toBe(false)
    const plan = await operations[0].run(alice, {})
    expect(plan).toMatchObject({ ok: true, value: { terms: ["Product Designer", "UX Designer"] } })
  })
})
