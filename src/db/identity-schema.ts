import { sql } from "drizzle-orm"
import { check, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import type { ReadinessEvidence } from "../modules/identity/@types"
import { user } from "./auth-schema"

export const agent = pgTable(
  "agent",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("agent_user_unique").on(table.userId)],
)

export const agentStateTransition = pgTable(
  "agent_state_transition",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => agent.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    fromState: text("from_state"),
    toState: text("to_state").notNull(),
    reason: text("reason").notNull(),
    evidence: jsonb("evidence").$type<ReadinessEvidence>(),
    readinessFingerprint: text("readiness_fingerprint"),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("agent_state_transition_agent_position_unique").on(table.agentId, table.position),
    index("agent_state_transition_user_idx").on(table.userId),
    check("agent_state_transition_position_check", sql`${table.position} >= 1`),
    check(
      "agent_state_transition_first_check",
      sql`(${table.position} = 1) = (${table.fromState} is null)`,
    ),
    check(
      "agent_state_transition_state_check",
      sql`${table.toState} in ('provisioned', 'ready', 'paused', 'suspended', 'deleting', 'deleted') and (${table.fromState} is null or ${table.fromState} in ('provisioned', 'ready', 'paused', 'suspended', 'deleting', 'deleted'))`,
    ),
    check(
      "agent_state_transition_reason_check",
      sql`${table.reason} in ('provisioned', 'readiness_passed')`,
    ),
    check(
      "agent_state_transition_readiness_check",
      sql`(${table.toState} = 'ready') = (${table.evidence} is not null and coalesce(${table.readinessFingerprint} ~ '^[0-9a-f]{64}$', false))`,
    ),
  ],
)
