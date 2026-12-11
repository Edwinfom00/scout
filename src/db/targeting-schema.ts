import { sql } from "drizzle-orm"
import { bigint, check, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import type { CareerObjectivesContent } from "../modules/targeting/@types"
import { user } from "./auth-schema"

export const careerObjectivesVersion = pgTable(
  "career_objectives_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    objectives: jsonb("objectives").$type<CareerObjectivesContent>().notNull(),
    contentHash: text("content_hash").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("career_objectives_version_sequence_unique").on(table.sequence),
    unique("career_objectives_version_user_version_unique").on(table.userId, table.version),
    index("career_objectives_version_user_sequence_idx").on(table.userId, table.sequence),
    check("career_objectives_version_version_check", sql`${table.version} >= 1`),
    check("career_objectives_version_schema_version_check", sql`${table.schemaVersion} >= 1`),
    check("career_objectives_version_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
    check("career_objectives_version_objectives_check", sql`jsonb_typeof(${table.objectives}) = 'object'`),
  ],
)

export const currency = pgTable(
  "currency",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    numericCode: text("numeric_code"),
    minorUnits: integer("minor_units"),
    countryCodes: text("country_codes").array().notNull(),
    sourcePublishedOn: text("source_published_on").notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("currency_code_check", sql`${table.code} ~ '^[A-Z]{3}$'`),
    check("currency_minor_units_check", sql`${table.minorUnits} is null or ${table.minorUnits} between 0 and 4`),
    check("currency_name_check", sql`char_length(${table.name}) between 1 and 120`),
  ],
)
