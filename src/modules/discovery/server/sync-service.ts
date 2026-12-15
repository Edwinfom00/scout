import type {
  DiscoveryEventSink,
  DiscoveryResult,
  RefreshOutcome,
  RefreshRequest,
  SourceCatalogEntry,
  SourceHttpClient,
  SourceOutcome,
  SyncCounters,
  SyncReport,
  SyncRunRecord,
} from "@/modules/discovery/@types"
import {
  DISCOVERY_TASK_IDS,
  SOURCE_CATALOG_VERSION,
  SOURCE_HTTP_POLICY,
  SOURCE_POLICY_VERSION,
  SOURCE_SCHEDULE_POLICY,
} from "@/modules/discovery/constants/sources"
import type { AdapterRegistry } from "@/modules/discovery/server/adapters/registry"
import type { CatalogSyncResult, DiscoveryStore } from "@/modules/discovery/server/discovery-store"
import { planRefresh, syncWindowKey } from "@/modules/discovery/server/refresh-planner"
import { evaluateEligibility, isRetryableOutcome, nextHealth, sourceIdFor } from "@/modules/discovery/server/source-policy"
import type { DurableDispatcher } from "@/lib/trigger/durable-dispatch"
import type { IngestBatch, IngestResult } from "@/modules/opportunity-index/@types"

export class RetryableSyncError extends Error {
  constructor(readonly outcome: SourceOutcome) {
    super(`Source sync failed with ${outcome}`)
    this.name = "RetryableSyncError"
  }
}

export type SyncServiceOptions = {
  store: DiscoveryStore
  adapters: AdapterRegistry
  http: SourceHttpClient
  ingest: (batch: IngestBatch) => Promise<IngestResult>
  dispatcher: DurableDispatcher
  allowUnreviewed: () => boolean
  clock?: () => Date
  onEvent?: DiscoveryEventSink
  maxAttempts?: number
}

function emptyCounters(): SyncCounters {
  return { received: 0, created: 0, linked: 0, changed: 0, unchanged: 0, closed: 0, reopened: 0, rejected: 0, httpRequests: 0, responseBytes: 0 }
}

function report(run: SyncRunRecord, retryable = false): SyncReport {
  return { runId: run.id, sourceId: run.sourceId, state: run.state, outcome: run.outcome, counters: run.counters, retryable }
}

export function createSyncService({
  store,
  adapters,
  http,
  ingest,
  dispatcher,
  allowUnreviewed,
  clock = () => new Date(),
  onEvent = () => undefined,
  maxAttempts = SOURCE_HTTP_POLICY.maxAttempts,
}: SyncServiceOptions) {
  function emit(event: Parameters<DiscoveryEventSink>[0]) {
    try {
      onEvent(event)
    } catch {
      return
    }
  }

  async function registerCatalog(entries: readonly SourceCatalogEntry[]): Promise<CatalogSyncResult> {
    const withIds = entries.map((entry) => ({
      ...entry,
      id: sourceIdFor(entry),
      adapterVersion: adapters.get(entry.adapterKey).version,
    }))
    const result = await store.syncCatalog(withIds, SOURCE_CATALOG_VERSION, SOURCE_POLICY_VERSION)
    emit({ type: "discovery.catalog.synced", inserted: result.inserted, updated: result.updated })
    return result
  }

  async function dispatchRun(run: SyncRunRecord): Promise<boolean> {
    const outcome = await dispatcher.dispatch({
      taskId: DISCOVERY_TASK_IDS.syncSource,
      payload: { runId: run.id },
      workKey: run.workKey.replaceAll(/[^\w:.-]/g, "_"),
      concurrencyKey: run.sourceId.replaceAll(/[^\w:.-]/g, "_"),
      tags: [`source:${run.sourceId}`.slice(0, 128).replaceAll(/[^\w:.-]/g, "_")],
    })
    if (!outcome.ok) {
      await store.finishRun(run.id, { state: "failed", outcome: "unavailable", counters: null, durationMs: null, completedAt: clock() })
      emit({ type: "discovery.sync.dispatch_failed", runId: run.id, sourceId: run.sourceId, reason: outcome.reason })
      return false
    }
    await store.attachTriggerRun(run.id, outcome.runId)
    return true
  }

  async function requestRefresh(request: RefreshRequest): Promise<RefreshOutcome> {
    const now = clock()
    const sources = await store.listSources()
    const plan = planRefresh(sources, {
      now,
      allowUnreviewed: allowUnreviewed(),
      maxSources: Math.min(request.maxSources ?? SOURCE_SCHEDULE_POLICY.maxSourcesPerRefresh, SOURCE_SCHEDULE_POLICY.maxSourcesPerRefresh),
      force: request.force ?? false,
    })
    const dispatched: { sourceId: string; runId: string }[] = []
    const reused: string[] = []
    const failed: string[] = []
    const bySource = new Map(sources.map((source) => [source.id, source]))

    for (const sourceId of plan.due) {
      const source = bySource.get(sourceId)
      if (!source) continue
      const workKey = request.force ? `sync:${sourceId}:${request.trigger}:${request.correlationId}` : syncWindowKey(sourceId, now)
      const { run, created } = await store.createRun({
        sourceId,
        workKey,
        trigger: request.trigger,
        correlationId: request.correlationId,
        adapterVersion: source.adapterVersion,
        policyVersion: SOURCE_POLICY_VERSION,
      })
      if (!created && (run.triggerRunId !== null || run.state !== "queued")) {
        reused.push(sourceId)
        continue
      }
      if (await dispatchRun(run)) dispatched.push({ sourceId, runId: run.id })
      else failed.push(sourceId)
    }

    emit({
      type: "discovery.refresh.planned",
      correlationId: request.correlationId,
      due: plan.due.length,
      fresh: plan.fresh.length,
      ineligible: plan.ineligible.length,
      deferred: plan.deferred.length,
      dispatched: dispatched.length,
      reused: reused.length,
    })
    return { plan, dispatched, reused, failed }
  }

  async function finalizeFailure(run: SyncRunRecord, outcome: SourceOutcome, counters: SyncCounters, startedAt: number) {
    const source = await store.getSource(run.sourceId)
    const now = clock()
    await store.finishRun(run.id, { state: "failed", outcome, counters, durationMs: now.getTime() - startedAt, completedAt: now })
    if (source) {
      const health = nextHealth(source, outcome, now)
      await store.updateSource(source.id, { ...health, lastAttemptAt: now, lastOutcome: outcome })
    }
    emit({ type: "discovery.sync.failed", runId: run.id, sourceId: run.sourceId, outcome })
  }

  async function runSync(runId: string): Promise<SyncReport> {
    const startedAt = clock()
    const leaseUntil = new Date(startedAt.getTime() + SOURCE_SCHEDULE_POLICY.syncLeaseMinutes * 60_000)
    const claimed = await store.claimRun(runId, startedAt, leaseUntil)
    if (claimed === null) {
      const existing = await store.getRun(runId)
      if (existing === null) throw new Error("Sync run not found")
      return report(existing)
    }

    const source = await store.getSource(claimed.sourceId)
    const counters = emptyCounters()
    if (source === null) {
      await store.finishRun(claimed.id, { state: "skipped", outcome: "terminal", counters, durationMs: 0, completedAt: startedAt })
      return { ...report(claimed), state: "skipped", outcome: "terminal" }
    }
    const eligibility = evaluateEligibility(source, { now: startedAt, allowUnreviewed: allowUnreviewed() })
    if (!eligibility.eligible) {
      await store.finishRun(claimed.id, { state: "skipped", outcome: "policy_blocked", counters, durationMs: 0, completedAt: startedAt })
      emit({ type: "discovery.sync.skipped", runId: claimed.id, sourceId: source.id, reason: eligibility.reason })
      return { ...report(claimed), state: "skipped", outcome: "policy_blocked" }
    }

    const fetched = await adapters.get(source.adapterKey).fetchBoard(source, http)
    counters.httpRequests = fetched.requests
    counters.responseBytes = fetched.bytes

    if (!fetched.ok) {
      if (isRetryableOutcome(fetched.outcome) && claimed.attempts < maxAttempts) {
        await store.finishRun(claimed.id, { state: "queued", outcome: fetched.outcome, counters, durationMs: null, completedAt: null })
        emit({ type: "discovery.sync.retrying", runId: claimed.id, sourceId: source.id, outcome: fetched.outcome, attempt: claimed.attempts })
        throw new RetryableSyncError(fetched.outcome)
      }
      await finalizeFailure(claimed, fetched.outcome, counters, startedAt.getTime())
      return { ...report(claimed), state: "failed", outcome: fetched.outcome, counters }
    }

    const ingested = await ingest({
      sourceId: source.id,
      syncRunId: claimed.id,
      observedAt: startedAt,
      listings: fetched.listings,
      complete: fetched.complete,
    })
    Object.assign(counters, ingested.counters)
    counters.rejected += fetched.skipped
    const outcome: SourceOutcome = ingested.closureSkipped || fetched.skipped > 0 || ingested.rejections.length > 0 ? "partial" : "success"
    const finishedAt = clock()
    const state = outcome === "success" ? "completed" : "partial"
    await store.finishRun(claimed.id, {
      state,
      outcome,
      counters,
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      completedAt: finishedAt,
    })
    await store.updateSource(source.id, {
      ...nextHealth(source, outcome, finishedAt),
      lastAttemptAt: finishedAt,
      lastSuccessAt: finishedAt,
      lastListingCount: fetched.listings.length,
      lastOutcome: outcome,
    })
    emit({
      type: "discovery.sync.completed",
      runId: claimed.id,
      sourceId: source.id,
      outcome,
      received: counters.received,
      created: counters.created,
      linked: counters.linked,
      changed: counters.changed,
      unchanged: counters.unchanged,
      closed: counters.closed,
      rejected: counters.rejected,
      httpRequests: counters.httpRequests,
      responseBytes: counters.responseBytes,
      durationMs: finishedAt.getTime() - startedAt.getTime(),
    })
    return { runId: claimed.id, sourceId: source.id, state, outcome, counters, retryable: false }
  }

  async function failInterruptedRun(runId: string): Promise<void> {
    const run = await store.getRun(runId)
    if (run === null || ["completed", "partial", "failed", "skipped", "cancelled"].includes(run.state)) return
    await finalizeFailure(run, run.outcome ?? "retryable", run.counters ?? emptyCounters(), run.startedAt?.getTime() ?? clock().getTime())
  }

  async function reap(): Promise<string[]> {
    const reaped = await store.reapExpiredLeases(clock())
    for (const runId of reaped) emit({ type: "discovery.sync.reaped", runId })
    return reaped
  }

  async function setSourceState(
    sourceId: string,
    patch: { enabled?: boolean; priority?: number; paused?: boolean },
  ): Promise<DiscoveryResult<true>> {
    const source = await store.getSource(sourceId)
    if (source === null) return { ok: false, error: "source_not_found" }
    await store.updateSource(sourceId, {
      ...(patch.enabled === undefined ? {} : { enabled: patch.enabled }),
      ...(patch.priority === undefined ? {} : { priority: Math.min(1000, Math.max(0, Math.round(patch.priority))) }),
      ...(patch.paused === undefined
        ? {}
        : patch.paused
          ? { health: "paused" as const }
          : { health: "healthy" as const, consecutiveFailures: 0, circuitOpenUntil: null }),
    })
    emit({ type: "discovery.source.updated", sourceId })
    return { ok: true, value: true }
  }

  return { registerCatalog, requestRefresh, runSync, failInterruptedRun, reap, setSourceState, listSources: () => store.listSources(), listRuns: store.listRuns }
}

export type SyncService = ReturnType<typeof createSyncService>
