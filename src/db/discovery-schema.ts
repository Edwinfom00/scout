import { sql } from "drizzle-orm"
import { bigint, boolean, check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"

export const discoverySource = pgTable(
  "discovery_source",
  {
    id: text("id").primaryKey(),
    adapterKey: text("adapter_key").notNull(),
    adapterVersion: text("adapter_version").notNull(),
    boardToken: text("board_token").notNull(),
    instance: text("instance").notNull().default("global"),
    organizationName: text("organization_name").notNull(),
    organizationWebsite: text("organization_website"),
    catalogVersion: text("catalog_version").notNull(),
    priority: integer("priority").notNull().default(100),
    enabled: boolean("enabled").notNull().default(true),
    review: text("review").notNull().default("pending"),
    reviewNote: text("review_note"),
    policyVersion: text("policy_version").notNull(),
    health: text("health").notNull().default("healthy"),
    consecutiveFailures: integer("consecutive_failures").notNull().default(0),
    circuitOpenUntil: timestamp("circuit_open_until", { withTimezone: true }),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
    lastListingCount: integer("last_listing_count"),
    lastOutcome: text("last_outcome"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("discovery_source_schedule_idx").on(table.enabled, table.priority, table.lastSuccessAt),
    check("discovery_source_id_check", sql`${table.id} ~ '^(ats|search):[a-z]+:[A-Za-z0-9._-]{1,120}$'`),
    check("discovery_source_adapter_check", sql`${table.adapterKey} in ('greenhouse', 'lever', 'ashby')`),
    check("discovery_source_instance_check", sql`${table.instance} in ('global', 'eu')`),
    check("discovery_source_review_check", sql`${table.review} in ('pending', 'approved', 'rejected', 'expired')`),
    check("discovery_source_health_check", sql`${table.health} in ('healthy', 'degraded', 'paused', 'circuit_open')`),
    check("discovery_source_priority_check", sql`${table.priority} between 0 and 1000`),
    check("discovery_source_failures_check", sql`${table.consecutiveFailures} >= 0`),
  ],
)

export type DiscoverySyncCounters = {
  httpRequests: number
  responseBytes: number
  received: number
  created: number
  linked: number
  changed: number
  unchanged: number
  closed: number
  reopened: number
  rejected: number
}

export const discoverySyncRun = pgTable(
  "discovery_sync_run",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    sourceId: text("source_id")
      .notNull()
      .references(() => discoverySource.id, { onDelete: "cascade" }),
    workKey: text("work_key").notNull().unique("discovery_sync_run_work_key_unique"),
    trigger: text("trigger").notNull(),
    state: text("state").notNull().default("queued"),
    correlationId: text("correlation_id").notNull(),
    triggerRunId: text("trigger_run_id"),
    attempts: integer("attempts").notNull().default(0),
    adapterVersion: text("adapter_version").notNull(),
    policyVersion: text("policy_version").notNull(),
    outcome: text("outcome"),
    counters: jsonb("counters").$type<DiscoverySyncCounters>(),
    durationMs: integer("duration_ms"),
    leaseExpiresAt: timestamp("lease_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("discovery_sync_run_source_idx").on(table.sourceId, table.sequence),
    index("discovery_sync_run_state_idx").on(table.state, table.leaseExpiresAt),
    check("discovery_sync_run_trigger_check", sql`${table.trigger} in ('scheduled', 'requested', 'operator')`),
    check(
      "discovery_sync_run_state_check",
      sql`${table.state} in ('queued', 'running', 'completed', 'partial', 'failed', 'skipped', 'cancelled')`,
    ),
    check("discovery_sync_run_attempts_check", sql`${table.attempts} >= 0`),
  ],
)
