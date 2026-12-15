import { sql } from "drizzle-orm"
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import type { MatchEvaluation, SearchRunCounters, SearchRunPlan, SemanticAnalysis } from "../modules/matching/@types"
import { user } from "./auth-schema"
import { opportunity } from "./opportunity-index-schema"

export const opportunitySearchRun = pgTable(
  "opportunity_search_run",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    trigger: text("trigger").notNull(),
    state: text("state").notNull().default("queued"),
    workKey: text("work_key").notNull().unique("opportunity_search_run_work_key_unique"),
    correlationId: text("correlation_id").notNull(),
    triggerRunId: text("trigger_run_id"),
    attempts: integer("attempts").notNull().default(0),
    terms: text("terms").array().notNull().default(sql`'{}'::text[]`),
    inputFingerprint: text("input_fingerprint"),
    plan: jsonb("plan").$type<SearchRunPlan>(),
    cursor: bigint("cursor", { mode: "number" }).notNull().default(0),
    counters: jsonb("counters").$type<SearchRunCounters>().notNull(),
    failure: text("failure"),
    activeMs: integer("active_ms").notNull().default(0),
    chargedSeconds: integer("charged_seconds").notNull().default(0),
    parentRunId: uuid("parent_run_id"),
    leaseExpiresAt: timestamp("lease_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("opportunity_search_run_user_idx").on(table.userId, table.sequence),
    index("opportunity_search_run_state_idx").on(table.state, table.leaseExpiresAt),
    check("opportunity_search_run_trigger_check", sql`${table.trigger} in ('manual', 'scheduled', 'follow_up', 'resumed')`),
    check(
      "opportunity_search_run_state_check",
      sql`${table.state} in ('queued', 'running', 'completed', 'partial', 'failed', 'cancelled', 'budget_paused')`,
    ),
    check("opportunity_search_run_cursor_check", sql`${table.cursor} >= 0`),
    check("opportunity_search_run_usage_check", sql`${table.activeMs} >= 0 and ${table.chargedSeconds} >= 0`),
  ],
)

export const opportunityMatch = pgTable(
  "opportunity_match",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunity.id, { onDelete: "cascade" }),
    opportunityVersion: integer("opportunity_version").notNull(),
    inputFingerprint: text("input_fingerprint").notNull(),
    evaluationVersion: text("evaluation_version").notNull(),
    outcome: text("outcome").notNull(),
    score: integer("score").notNull(),
    confidence: real("confidence").notNull(),
    evaluation: jsonb("evaluation").$type<MatchEvaluation>().notNull(),
    title: text("title").notNull(),
    organization: text("organization").notNull(),
    organizationKey: text("organization_key").notNull(),
    workplaceMode: text("workplace_mode").notNull(),
    countryCodes: text("country_codes").array().notNull().default(sql`'{}'::text[]`),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    runId: uuid("run_id"),
    firstMatchedAt: timestamp("first_matched_at", { withTimezone: true }).defaultNow().notNull(),
    evaluatedAt: timestamp("evaluated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ name: "opportunity_match_pk", columns: [table.userId, table.opportunityId] }),
    index("opportunity_match_user_score_idx").on(table.userId, table.outcome, table.score),
    index("opportunity_match_user_recent_idx").on(table.userId, table.firstMatchedAt),
    check("opportunity_match_outcome_check", sql`${table.outcome} in ('eligible', 'review', 'excluded')`),
    check("opportunity_match_score_check", sql`${table.score} between 0 and 100`),
    check("opportunity_match_confidence_check", sql`${table.confidence} between 0 and 1`),
  ],
)

export const opportunityUserState = pgTable(
  "opportunity_user_state",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunity.id, { onDelete: "cascade" }),
    state: text("state").notNull().default("new"),
    interested: boolean("interested").notNull().default(false),
    dismissedVersion: integer("dismissed_version"),
    presentedAt: timestamp("presented_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ name: "opportunity_user_state_pk", columns: [table.userId, table.opportunityId] }),
    index("opportunity_user_state_user_idx").on(table.userId, table.state),
    check("opportunity_user_state_state_check", sql`${table.state} in ('new', 'saved', 'dismissed', 'applied')`),
  ],
)

export const opportunityFeedback = pgTable(
  "opportunity_feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunity.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    opportunityVersion: integer("opportunity_version").notNull(),
    organizationKey: text("organization_key").notNull(),
    countryCodes: text("country_codes").array().notNull().default(sql`'{}'::text[]`),
    evaluationVersion: text("evaluation_version"),
    score: integer("score"),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    retractedAt: timestamp("retracted_at", { withTimezone: true }),
  },
  (table) => [
    unique("opportunity_feedback_sequence_unique").on(table.sequence),
    index("opportunity_feedback_user_idx").on(table.userId, table.sequence),
    index("opportunity_feedback_opportunity_idx").on(table.userId, table.opportunityId),
    check(
      "opportunity_feedback_kind_check",
      sql`${table.kind} in ('interested', 'not_interested', 'saved', 'dismissed', 'already_applied', 'not_relevant', 'incorrect_match', 'wrong_location', 'salary_mismatch')`,
    ),
  ],
)

export const opportunityMatchAnalysis = pgTable(
  "opportunity_match_analysis",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cacheKey: text("cache_key").notNull(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunity.id, { onDelete: "cascade" }),
    promptVersion: text("prompt_version").notNull(),
    modelKey: text("model_key").notNull(),
    analysis: jsonb("analysis").$type<SemanticAnalysis>(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("opportunity_match_analysis_cache_unique").on(table.userId, table.cacheKey),
    check("opportunity_match_analysis_cache_key_check", sql`${table.cacheKey} ~ '^[0-9a-f]{64}$'`),
  ],
)
