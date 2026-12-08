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
import type {
  CvImportFailure,
  CvImportProposal,
  CvSectionsProgress,
  ProfileFacts,
} from "../modules/professional-profile/@types"
import {
  CV_IMPORT_FAILURES,
  CV_IMPORT_STATUSES,
  FACT_VERIFICATION_STATES,
} from "../modules/professional-profile/constants/profile"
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

export const profileCvImportStatus = pgEnum("profile_cv_import_status", CV_IMPORT_STATUSES)

export const profileCvImportFailure = pgEnum("profile_cv_import_failure", CV_IMPORT_FAILURES)

export const profileCvImport = pgTable(
  "profile_cv_import",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: profileCvImportStatus("status").notNull(),
    fileName: text("file_name").notNull(),
    pageCount: integer("page_count"),
    sections: jsonb("sections").$type<CvSectionsProgress>().notNull(),
    proposal: jsonb("proposal").$type<CvImportProposal>(),
    failure: profileCvImportFailure("failure").$type<CvImportFailure>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("profile_cv_import_user_unique").on(table.userId),
    check("profile_cv_import_sections_check", sql`jsonb_typeof(${table.sections}) = 'object'`),
    check(
      "profile_cv_import_outcome_check",
      sql`(${table.status} = 'ready') = (${table.proposal} is not null) and (${table.status} = 'failed') = (${table.failure} is not null)`,
    ),
  ],
)
