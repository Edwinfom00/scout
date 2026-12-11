import { sql } from "drizzle-orm"
import { bigint, check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const delegationModeSelection = pgTable(
  "delegation_mode_selection",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    catalogVersion: text("catalog_version").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("delegation_mode_selection_sequence_unique").on(table.sequence),
    index("delegation_mode_selection_user_sequence_idx").on(table.userId, table.sequence),
    check("delegation_mode_selection_mode_check", sql`${table.mode} in ('discovery', 'copilot', 'autopilot')`),
  ],
)

export const actionClassDecision = pgTable(
  "action_class_decision",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actionClass: text("action_class").notNull(),
    connection: text("connection").notNull(),
    connectionRecordId: uuid("connection_record_id"),
    decision: text("decision").notNull(),
    dailyLimit: integer("daily_limit"),
    disclosureVersion: text("disclosure_version").notNull(),
    disclosureHash: text("disclosure_hash").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("action_class_decision_sequence_unique").on(table.sequence),
    index("action_class_decision_user_sequence_idx").on(table.userId, table.sequence),
    check("action_class_decision_action_class_check", sql`${table.actionClass} in ('email.send')`),
    check("action_class_decision_connection_check", sql`${table.connection} in ('gmail', 'outlook')`),
    check("action_class_decision_decision_check", sql`${table.decision} in ('granted', 'withheld')`),
    check(
      "action_class_decision_daily_limit_check",
      sql`(${table.decision} = 'granted' and ${table.dailyLimit} in (1, 3, 5, 10) and ${table.connectionRecordId} is not null) or (${table.decision} = 'withheld' and ${table.dailyLimit} is null and ${table.connectionRecordId} is null)`,
    ),
    check("action_class_decision_disclosure_hash_check", sql`${table.disclosureHash} ~ '^[0-9a-f]{64}$'`),
  ],
)
