import { sql } from "drizzle-orm"
import { bigint, check, index, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const toolConnectionDecision = pgTable(
  "tool_connection_decision",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toolkit: text("toolkit").notNull(),
    decision: text("decision").notNull(),
    access: text("access").array().notNull(),
    catalogVersion: text("catalog_version").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("tool_connection_decision_sequence_unique").on(table.sequence),
    index("tool_connection_decision_user_sequence_idx").on(table.userId, table.sequence),
    check(
      "tool_connection_decision_toolkit_check",
      sql`${table.toolkit} in ('gmail', 'outlook', 'googlecalendar', 'github', 'slack', 'linkedin')`,
    ),
    check(
      "tool_connection_decision_decision_check",
      sql`${table.decision} in ('authorized', 'connected', 'skipped', 'deferred', 'disconnected')`,
    ),
    check("tool_connection_decision_access_check", sql`${table.access} <@ array['read', 'act']::text[]`),
    check(
      "tool_connection_decision_authorized_access_check",
      sql`${table.decision} not in ('authorized', 'connected') or cardinality(${table.access}) >= 1`,
    ),
  ],
)
