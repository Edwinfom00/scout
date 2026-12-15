import { describe, expect, it } from "vitest"
import { createInMemoryDispatcher } from "@/lib/trigger/in-memory-dispatcher"
import type { AdapterFetch, SourceAdapter, SourceCatalogEntry, SourceRegistration } from "@/modules/discovery/@types"
import { createAdapterRegistry } from "@/modules/discovery/server/adapters/registry"
import { planRefresh } from "@/modules/discovery/server/refresh-planner"
import { evaluateEligibility, nextHealth } from "@/modules/discovery/server/source-policy"
import { RetryableSyncError, createSyncService } from "@/modules/discovery/server/sync-service"
import { createMemoryDiscoveryStore } from "@/modules/discovery/server/__tests__/memory-discovery-store"
import { createIngestService } from "@/modules/opportunity-index/server/ingest-service"
import { NOW, createFixtureResolver, listing } from "@/modules/opportunity-index/server/__tests__/fixtures"
import { createMemoryIndexStore } from "@/modules/opportunity-index/server/__tests__/memory-index-store"

const CATALOG: SourceCatalogEntry[] = [
  { adapterKey: "greenhouse", boardToken: "northwind", instance: "global", organizationName: "Northwind", organizationWebsite: null, priority: 100 },
  { adapterKey: "lever", boardToken: "contoso", instance: "eu", organizationName: "Contoso", organizationWebsite: null, priority: 50 },
]

function scriptedAdapter(key: "greenhouse" | "lever", script: AdapterFetch[]): SourceAdapter & { calls: number } {
  const adapter = {
    key,
    version: `${key}.test`,
    calls: 0,
    async fetchBoard() {
      const next = script[Math.min(adapter.calls, script.length - 1)]
      adapter.calls += 1
      return next
    },
  }
  return adapter
}

function setup(options: { allowUnreviewed?: boolean; greenhouse?: AdapterFetch[]; lever?: AdapterFetch[]; now?: Date } = {}) {
  const store = createMemoryDiscoveryStore()
  const index = createMemoryIndexStore()
  const dispatcher = createInMemoryDispatcher()
  const events: string[] = []
  const greenhouse = scriptedAdapter("greenhouse", options.greenhouse ?? [{ ok: true, listings: [listing()], complete: true, requests: 1, bytes: 500, skipped: 0 }])
  const lever = scriptedAdapter("lever", options.lever ?? [{ ok: true, listings: [], complete: true, requests: 1, bytes: 2, skipped: 0 }])
  let now = options.now ?? NOW
  const service = createSyncService({
    store,
    adapters: createAdapterRegistry([greenhouse, lever]),
    http: { getJson: async () => ({ ok: false, outcome: "terminal", status: null, requests: 0, bytes: 0, retryAfterMs: null }) },
    ingest: createIngestService({ store: index, resolver: createFixtureResolver() }).ingest,
    dispatcher,
    allowUnreviewed: () => options.allowUnreviewed ?? true,
    clock: () => now,
    onEvent: (event) => events.push(event.type),
  })
  return { store, index, dispatcher, events, greenhouse, lever, service, advance: (ms: number) => (now = new Date(now.getTime() + ms)) }
}

describe("source policy", () => {
  const base = (patch: Partial<SourceRegistration> = {}): SourceRegistration => ({
    id: "ats:greenhouse:northwind",
    adapterKey: "greenhouse",
    adapterVersion: "x",
    boardToken: "northwind",
    instance: "global",
    organizationName: "Northwind",
    organizationWebsite: null,
    catalogVersion: "x",
    priority: 100,
    enabled: true,
    review: "approved",
    reviewNote: null,
    policyVersion: "source-policy.1",
    health: "healthy",
    consecutiveFailures: 0,
    circuitOpenUntil: null,
    lastAttemptAt: null,
    lastSuccessAt: null,
    lastListingCount: null,
    lastOutcome: null,
    ...patch,
  })

  it("requires approval unless unreviewed sources are explicitly allowed", () => {
    expect(evaluateEligibility(base({ review: "pending" }), { now: NOW, allowUnreviewed: false })).toEqual({ eligible: false, reason: "review_not_approved" })
    expect(evaluateEligibility(base({ review: "pending" }), { now: NOW, allowUnreviewed: true })).toEqual({ eligible: true })
    expect(evaluateEligibility(base({ review: "rejected" }), { now: NOW, allowUnreviewed: true })).toEqual({ eligible: false, reason: "review_rejected" })
  })

  it("blocks disabled, paused, outdated-policy, and open-circuit sources", () => {
    const context = { now: NOW, allowUnreviewed: true }
    expect(evaluateEligibility(base({ enabled: false }), context)).toMatchObject({ reason: "disabled" })
    expect(evaluateEligibility(base({ health: "paused" }), context)).toMatchObject({ reason: "paused" })
    expect(evaluateEligibility(base({ policyVersion: "old" }), context)).toMatchObject({ reason: "policy_outdated" })
    expect(evaluateEligibility(base({ circuitOpenUntil: new Date(NOW.getTime() + 1) }), context)).toMatchObject({ reason: "circuit_open" })
    expect(evaluateEligibility(base({ health: "circuit_open", circuitOpenUntil: new Date(NOW.getTime() - 1) }), context)).toEqual({ eligible: true })
  })

  it("opens the circuit after repeated failures and pauses on denial", () => {
    expect(nextHealth({ consecutiveFailures: 0 }, "retryable", NOW)).toMatchObject({ health: "degraded", consecutiveFailures: 1 })
    expect(nextHealth({ consecutiveFailures: 2 }, "retryable", NOW)).toMatchObject({ health: "circuit_open", consecutiveFailures: 3 })
    expect(nextHealth({ consecutiveFailures: 0 }, "policy_blocked", NOW)).toMatchObject({ health: "paused" })
    expect(nextHealth({ consecutiveFailures: 5 }, "success", NOW)).toEqual({ health: "healthy", consecutiveFailures: 0, circuitOpenUntil: null })
  })

  it("plans only due eligible sources in priority order within the bound", () => {
    const sources = [
      base({ id: "a", priority: 100, lastSuccessAt: null }),
      base({ id: "b", priority: 10, lastSuccessAt: null }),
      base({ id: "c", priority: 10, lastSuccessAt: new Date(NOW.getTime() - 60_000) }),
      base({ id: "d", enabled: false }),
    ]
    const plan = planRefresh(sources, { now: NOW, allowUnreviewed: true, maxSources: 1, force: false })
    expect(plan).toEqual({ due: ["b"], fresh: ["c"], ineligible: [{ sourceId: "d", reason: "disabled" }], deferred: ["a"] })
  })
})

describe("sync service", () => {
  it("registers the catalog idempotently with stable ids", async () => {
    const { service, store } = setup()
    expect(await service.registerCatalog(CATALOG)).toEqual({ inserted: 2, updated: 0 })
    expect(await service.registerCatalog(CATALOG)).toEqual({ inserted: 0, updated: 2 })
    expect([...store.sources.keys()].sort()).toEqual(["ats:greenhouse:northwind", "ats:lever:contoso.eu"])
  })

  it("dispatches due sources once per window and reuses existing runs", async () => {
    const { service, dispatcher } = setup()
    await service.registerCatalog(CATALOG)
    const first = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    expect(first.dispatched.map((entry) => entry.sourceId)).toEqual(["ats:lever:contoso.eu", "ats:greenhouse:northwind"])
    const second = await service.requestRefresh({ trigger: "requested", correlationId: "c2" })
    expect(second.dispatched).toEqual([])
    expect(second.reused).toHaveLength(2)
    expect(dispatcher.dispatched).toHaveLength(2)
    expect(dispatcher.dispatched[0]).toMatchObject({ taskId: "discovery.sync-source", concurrencyKey: "ats:lever:contoso.eu" })
  })

  it("refuses to plan unreviewed sources when they are not allowed", async () => {
    const { service } = setup({ allowUnreviewed: false })
    await service.registerCatalog(CATALOG)
    const outcome = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    expect(outcome.dispatched).toEqual([])
    expect(outcome.plan.ineligible.map((entry) => entry.reason)).toEqual(["review_not_approved", "review_not_approved"])
  })

  it("runs a sync end to end, ingests listings, and records health and counters", async () => {
    const { service, store, index } = setup()
    await service.registerCatalog(CATALOG)
    const { dispatched } = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    const run = dispatched.find((entry) => entry.sourceId === "ats:greenhouse:northwind")
    const report = await service.runSync(run?.runId ?? "")
    expect(report).toMatchObject({ state: "completed", outcome: "success", counters: { received: 1, created: 1, httpRequests: 1, responseBytes: 500 } })
    expect(index.opportunities.size).toBe(1)
    expect(store.sources.get("ats:greenhouse:northwind")).toMatchObject({ health: "healthy", lastListingCount: 1, lastSuccessAt: NOW })
    expect(await service.runSync(run?.runId ?? "")).toMatchObject({ state: "completed" })
    expect(index.records).toHaveLength(1)
  })

  it("requeues retryable failures and finalizes after the last attempt", async () => {
    const failure: AdapterFetch = { ok: false, outcome: "retryable", requests: 3, bytes: 0, retryAfterMs: null }
    const { service, store } = setup({ greenhouse: [failure] })
    await service.registerCatalog(CATALOG)
    const { dispatched } = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    const runId = dispatched.find((entry) => entry.sourceId === "ats:greenhouse:northwind")?.runId ?? ""
    await expect(service.runSync(runId)).rejects.toBeInstanceOf(RetryableSyncError)
    expect(store.runs.get(runId)?.state).toBe("queued")
    await expect(service.runSync(runId)).rejects.toBeInstanceOf(RetryableSyncError)
    const final = await service.runSync(runId)
    expect(final).toMatchObject({ state: "failed", outcome: "retryable" })
    expect(store.sources.get("ats:greenhouse:northwind")).toMatchObject({ health: "degraded", consecutiveFailures: 1 })
  })

  it("pauses a source that disappeared and does not retry it", async () => {
    const { service, store } = setup({ greenhouse: [{ ok: false, outcome: "not_found", requests: 1, bytes: 0, retryAfterMs: null }] })
    await service.registerCatalog(CATALOG)
    const { dispatched } = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    const runId = dispatched.find((entry) => entry.sourceId === "ats:greenhouse:northwind")?.runId ?? ""
    expect(await service.runSync(runId)).toMatchObject({ state: "failed", outcome: "not_found" })
    expect(store.sources.get("ats:greenhouse:northwind")?.health).toBe("paused")
  })

  it("rechecks eligibility at execution time", async () => {
    const { service, greenhouse } = setup()
    await service.registerCatalog(CATALOG)
    const { dispatched } = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    await service.setSourceState("ats:greenhouse:northwind", { enabled: false })
    const runId = dispatched.find((entry) => entry.sourceId === "ats:greenhouse:northwind")?.runId ?? ""
    expect(await service.runSync(runId)).toMatchObject({ state: "skipped", outcome: "policy_blocked" })
    expect(greenhouse.calls).toBe(0)
  })

  it("reaps runs whose lease expired so they can be inspected and retried", async () => {
    const { service, store, advance } = setup()
    await service.registerCatalog(CATALOG)
    const { dispatched } = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    const runId = dispatched[0].runId
    await store.claimRun(runId, NOW, new Date(NOW.getTime() + 1000))
    advance(60_000)
    expect(await service.reap()).toEqual([runId])
    expect(store.runs.get(runId)).toMatchObject({ state: "failed", outcome: "retryable" })
  })

  it("marks the run failed when dispatch is unavailable", async () => {
    const { service, dispatcher, store } = setup()
    await service.registerCatalog(CATALOG)
    dispatcher.failNextWith("unavailable")
    const outcome = await service.requestRefresh({ trigger: "scheduled", correlationId: "c1" })
    expect(outcome.failed).toEqual(["ats:lever:contoso.eu"])
    expect([...store.runs.values()][0]).toMatchObject({ state: "failed", outcome: "unavailable" })
  })
})
