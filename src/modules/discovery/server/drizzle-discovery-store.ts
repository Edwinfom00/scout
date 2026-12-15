import "server-only"
import { and, asc, desc, eq, inArray, lt, or, sql } from "drizzle-orm"
import type { Database } from "@/db"
import { discoverySource, discoverySyncRun } from "@/db/discovery-schema"
import type {
  SourceAdapterKey,
  SourceHealth,
  SourceInstance,
  SourceOutcome,
  SourceRegistration,
  SourceReviewState,
  SyncRunRecord,
  SyncRunState,
  SyncTrigger,
} from "@/modules/discovery/@types"
import type { DiscoveryStore } from "@/modules/discovery/server/discovery-store"

type SourceRow = typeof discoverySource.$inferSelect

type RunRow = typeof discoverySyncRun.$inferSelect

function toSource(row: SourceRow): SourceRegistration {
  return {
    id: row.id,
    adapterKey: row.adapterKey as SourceAdapterKey,
    adapterVersion: row.adapterVersion,
    boardToken: row.boardToken,
    instance: row.instance as SourceInstance,
    organizationName: row.organizationName,
    organizationWebsite: row.organizationWebsite,
    catalogVersion: row.catalogVersion,
    priority: row.priority,
    enabled: row.enabled,
    review: row.review as SourceReviewState,
    reviewNote: row.reviewNote,
    policyVersion: row.policyVersion,
    health: row.health as SourceHealth,
    consecutiveFailures: row.consecutiveFailures,
    circuitOpenUntil: row.circuitOpenUntil,
    lastAttemptAt: row.lastAttemptAt,
    lastSuccessAt: row.lastSuccessAt,
    lastListingCount: row.lastListingCount,
    lastOutcome: row.lastOutcome as SourceOutcome | null,
  }
}

function toRun(row: RunRow): SyncRunRecord {
  return {
    id: row.id,
    sequence: row.sequence,
    sourceId: row.sourceId,
    workKey: row.workKey,
    trigger: row.trigger as SyncTrigger,
    state: row.state as SyncRunState,
    correlationId: row.correlationId,
    triggerRunId: row.triggerRunId,
    attempts: row.attempts,
    adapterVersion: row.adapterVersion,
    policyVersion: row.policyVersion,
    outcome: row.outcome as SourceOutcome | null,
    counters: row.counters,
    durationMs: row.durationMs,
    leaseExpiresAt: row.leaseExpiresAt,
    createdAt: row.createdAt,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
  }
}

export function createDrizzleDiscoveryStore(db: Database): DiscoveryStore {
  return {
    async listSources() {
      const rows = await db.select().from(discoverySource).orderBy(asc(discoverySource.priority), asc(discoverySource.id))
      return rows.map(toSource)
    },

    async getSource(sourceId) {
      const [row] = await db.select().from(discoverySource).where(eq(discoverySource.id, sourceId)).limit(1)
      return row ? toSource(row) : null
    },

    async syncCatalog(entries, catalogVersion, policyVersion) {
      if (entries.length === 0) return { inserted: 0, updated: 0 }
      const existing = new Set(
        (await db.select({ id: discoverySource.id }).from(discoverySource).where(inArray(discoverySource.id, entries.map((entry) => entry.id)))).map(
          (row) => row.id,
        ),
      )
      await db
        .insert(discoverySource)
        .values(
          entries.map((entry) => ({
            id: entry.id,
            adapterKey: entry.adapterKey,
            adapterVersion: entry.adapterVersion,
            boardToken: entry.boardToken,
            instance: entry.instance,
            organizationName: entry.organizationName,
            organizationWebsite: entry.organizationWebsite,
            catalogVersion,
            priority: entry.priority,
            policyVersion,
          })),
        )
        .onConflictDoUpdate({
          target: discoverySource.id,
          set: {
            adapterVersion: sql`excluded.adapter_version`,
            organizationName: sql`excluded.organization_name`,
            organizationWebsite: sql`excluded.organization_website`,
            catalogVersion: sql`excluded.catalog_version`,
            policyVersion: sql`excluded.policy_version`,
            updatedAt: sql`now()`,
          },
        })
      const inserted = entries.filter((entry) => !existing.has(entry.id)).length
      return { inserted, updated: entries.length - inserted }
    },

    async updateSource(sourceId, patch) {
      await db.update(discoverySource).set({ ...patch, updatedAt: new Date() }).where(eq(discoverySource.id, sourceId))
    },

    async createRun(run) {
      const [created] = await db.insert(discoverySyncRun).values(run).onConflictDoNothing({ target: discoverySyncRun.workKey }).returning()
      if (created) return { run: toRun(created), created: true }
      const [existing] = await db.select().from(discoverySyncRun).where(eq(discoverySyncRun.workKey, run.workKey)).limit(1)
      return { run: toRun(existing), created: false }
    },

    async attachTriggerRun(runId, triggerRunId) {
      await db.update(discoverySyncRun).set({ triggerRunId }).where(eq(discoverySyncRun.id, runId))
    },

    async claimRun(runId, now, leaseUntil) {
      const [row] = await db
        .update(discoverySyncRun)
        .set({
          state: "running",
          attempts: sql`${discoverySyncRun.attempts} + 1`,
          leaseExpiresAt: leaseUntil,
          startedAt: sql`coalesce(${discoverySyncRun.startedAt}, ${now.toISOString()}::timestamptz)`,
        })
        .where(
          and(
            eq(discoverySyncRun.id, runId),
            or(eq(discoverySyncRun.state, "queued"), and(eq(discoverySyncRun.state, "running"), lt(discoverySyncRun.leaseExpiresAt, now))),
          ),
        )
        .returning()
      return row ? toRun(row) : null
    },

    async finishRun(runId, completion) {
      await db
        .update(discoverySyncRun)
        .set({
          state: completion.state,
          outcome: completion.outcome,
          counters: completion.counters,
          durationMs: completion.durationMs,
          completedAt: completion.completedAt,
          leaseExpiresAt: null,
        })
        .where(eq(discoverySyncRun.id, runId))
    },

    async getRun(runId) {
      const [row] = await db.select().from(discoverySyncRun).where(eq(discoverySyncRun.id, runId)).limit(1)
      return row ? toRun(row) : null
    },

    async listRuns({ sourceId, limit }) {
      const rows = await db
        .select()
        .from(discoverySyncRun)
        .where(sourceId ? eq(discoverySyncRun.sourceId, sourceId) : undefined)
        .orderBy(desc(discoverySyncRun.sequence))
        .limit(limit)
      return rows.map(toRun)
    },

    async reapExpiredLeases(now) {
      const rows = await db
        .update(discoverySyncRun)
        .set({ state: "failed", outcome: "retryable", completedAt: now, leaseExpiresAt: null })
        .where(and(eq(discoverySyncRun.state, "running"), lt(discoverySyncRun.leaseExpiresAt, now)))
        .returning({ id: discoverySyncRun.id })
      return rows.map((row) => row.id)
    },
  }
}
