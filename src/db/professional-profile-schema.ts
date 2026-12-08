import { sql } from "drizzle-orm"
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import type { ProfileFacts } from "../modules/professional-profile/@types"
import { FACT_VERIFICATION_STATES } from "../modules/professional-profile/constants/profile"
import { user } from "./auth-schema"

export const profileFactVerification = pgEnum("profile_fact_verification", FACT_VERIFICATION_STATES)

export const professionalProfileVersion = pgTable(
  "professional_profile_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    facts: jsonb("facts").$type<ProfileFacts>().notNull(),
    verification: profileFactVerification("verification").notNull(),
    contentHash: text("content_hash").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("professional_profile_version_sequence_unique").on(table.sequence),
    unique("professional_profile_version_user_version_unique").on(table.userId, table.version),
    index("professional_profile_version_user_sequence_idx").on(table.userId, table.sequence),
    check("professional_profile_version_version_check", sql`${table.version} >= 1`),
    check("professional_profile_version_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
    check("professional_profile_version_facts_check", sql`jsonb_typeof(${table.facts}) = 'object'`),
  ],
)
