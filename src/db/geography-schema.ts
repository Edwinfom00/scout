import { sql } from "drizzle-orm"
import { bigint, check, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import type { GeographicTargetContent } from "../modules/geography/@types"
import { user } from "./auth-schema"

export const geographicTargetVersion = pgTable(
  "geographic_target_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    target: jsonb("target").$type<GeographicTargetContent>().notNull(),
    placeDataVersion: text("place_data_version").notNull(),
    contentHash: text("content_hash").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("geographic_target_version_sequence_unique").on(table.sequence),
    unique("geographic_target_version_user_version_unique").on(table.userId, table.version),
    index("geographic_target_version_user_sequence_idx").on(table.userId, table.sequence),
    check("geographic_target_version_version_check", sql`${table.version} >= 1`),
    check("geographic_target_version_schema_version_check", sql`${table.schemaVersion} >= 1`),
    check("geographic_target_version_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
    check("geographic_target_version_target_check", sql`jsonb_typeof(${table.target}) = 'object'`),
    check(
      "geographic_target_version_place_data_version_check",
      sql`char_length(${table.placeDataVersion}) between 1 and 128`,
    ),
  ],
)
