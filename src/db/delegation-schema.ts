import { sql } from "drizzle-orm"
import { bigint, check, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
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

export const delegationPolicyVersion = pgTable(
  "delegation_policy_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    schemaVersion: text("schema_version").notNull(),
    generatorVersion: text("generator_version").notNull(),
    language: text("language").notNull(),
    structure: jsonb("structure").notNull(),
    document: jsonb("document").notNull(),
    structureHash: text("structure_hash").notNull(),
    contentHash: text("content_hash").notNull(),
    pageCount: integer("page_count").notNull(),
    wordCount: integer("word_count").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("delegation_policy_version_sequence_unique").on(table.sequence),
    unique("delegation_policy_version_user_version_unique").on(table.userId, table.version),
    index("delegation_policy_version_user_sequence_idx").on(table.userId, table.sequence),
    check("delegation_policy_version_version_check", sql`${table.version} >= 1`),
    check("delegation_policy_version_page_count_check", sql`${table.pageCount} >= 10`),
    check("delegation_policy_version_structure_hash_check", sql`${table.structureHash} ~ '^[0-9a-f]{64}$'`),
    check("delegation_policy_version_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
  ],
)

export const delegationPolicyApproval = pgTable(
  "delegation_policy_approval",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    policyVersionId: uuid("policy_version_id")
      .notNull()
      .references(() => delegationPolicyVersion.id, { onDelete: "cascade" }),
    policyVersion: integer("policy_version").notNull(),
    contentHash: text("content_hash").notNull(),
    acknowledgedSections: jsonb("acknowledged_sections").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("delegation_policy_approval_sequence_unique").on(table.sequence),
    index("delegation_policy_approval_user_sequence_idx").on(table.userId, table.sequence),
    check("delegation_policy_approval_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
  ],
)
