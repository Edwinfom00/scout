import type { SourceRegistration, SyncRunRecord } from "@/modules/discovery/@types"
import type { DiscoveryStore } from "@/modules/discovery/server/discovery-store"

export type MemoryDiscoveryStore = DiscoveryStore & { sources: Map<string, SourceRegistration>; runs: Map<string, SyncRunRecord> }

export function createMemoryDiscoveryStore(): MemoryDiscoveryStore {
  const sources = new Map<string, SourceRegistration>()
  const runs = new Map<string, SyncRunRecord>()
  let sequence = 0

  return {
    sources,
    runs,
    async listSources() {
      return [...sources.values()].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
    },
    async getSource(sourceId) {
      return sources.get(sourceId) ?? null
    },
    async syncCatalog(entries, catalogVersion, policyVersion) {
      let inserted = 0
      for (const entry of entries) {
        const existing = sources.get(entry.id)
        if (existing) {
          sources.set(entry.id, { ...existing, adapterVersion: entry.adapterVersion, organizationName: entry.organizationName, catalogVersion, policyVersion })
          continue
        }
        inserted += 1
        sources.set(entry.id, {
          ...entry,
          catalogVersion,
          policyVersion,
          enabled: true,
          review: "pending",
          reviewNote: null,
          health: "healthy",
          consecutiveFailures: 0,
          circuitOpenUntil: null,
          lastAttemptAt: null,
          lastSuccessAt: null,
          lastListingCount: null,
          lastOutcome: null,
        })
      }
      return { inserted, updated: entries.length - inserted }
    },
    async updateSource(sourceId, patch) {
      const source = sources.get(sourceId)
      if (source) sources.set(sourceId, { ...source, ...patch })
    },
    async createRun(run) {
      const existing = [...runs.values()].find((candidate) => candidate.workKey === run.workKey)
      if (existing) return { run: existing, created: false }
      sequence += 1
      const record: SyncRunRecord = {
        ...run,
        id: `sync-${sequence}`,
        sequence,
        state: "queued",
        triggerRunId: null,
        attempts: 0,
        outcome: null,
        counters: null,
        durationMs: null,
        leaseExpiresAt: null,
        createdAt: new Date(),
        startedAt: null,
        completedAt: null,
      }
      runs.set(record.id, record)
      return { run: record, created: true }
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
    async finishRun(runId, completion) {
      const run = runs.get(runId)
      if (run) Object.assign(run, completion, { leaseExpiresAt: null })
    },
    async getRun(runId) {
      return runs.get(runId) ?? null
    },
    async listRuns({ sourceId, limit }) {
      return [...runs.values()].filter((run) => !sourceId || run.sourceId === sourceId).slice(-limit).reverse()
    },
    async reapExpiredLeases(now) {
      const reaped: string[] = []
      for (const run of runs.values()) {
        if (run.state === "running" && run.leaseExpiresAt !== null && run.leaseExpiresAt < now) {
          Object.assign(run, { state: "failed", outcome: "retryable", completedAt: now, leaseExpiresAt: null })
          reaped.push(run.id)
        }
      }
      return reaped
    },
  }
}
