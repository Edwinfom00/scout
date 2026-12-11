import { sql } from "drizzle-orm"
import { bigint, check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const communicationTemplateVersion = pgTable(
  "communication_template_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    templateKey: text("template_key").notNull(),
    purpose: text("purpose").notNull(),
    version: integer("version").notNull(),
    catalogVersion: text("catalog_version").notNull(),
    language: text("language").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    allowedModes: text("allowed_modes").array().notNull(),
    contentHash: text("content_hash").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("communication_template_version_sequence_unique").on(table.sequence),
    unique("communication_template_version_user_key_version_unique").on(table.userId, table.templateKey, table.version),
    index("communication_template_version_user_sequence_idx").on(table.userId, table.sequence),
    check(
      "communication_template_version_key_check",
      sql`${table.templateKey} in ('recruiter_outreach', 'application_cover_note', 'follow_up', 'interview_thank_you')`,
    ),
    check(
      "communication_template_version_purpose_check",
      sql`${table.purpose} in ('outreach', 'application', 'follow_up', 'thank_you')`,
    ),
    check("communication_template_version_version_check", sql`${table.version} >= 1`),
    check("communication_template_version_language_check", sql`${table.language} in ('en', 'fr')`),
    check("communication_template_version_subject_check", sql`char_length(${table.subject}) between 1 and 160`),
    check("communication_template_version_body_check", sql`char_length(${table.body}) between 20 and 3000`),
    check(
      "communication_template_version_modes_check",
      sql`${table.allowedModes} <@ array['copilot', 'autopilot']::text[]`,
    ),
    check("communication_template_version_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
  ],
)
