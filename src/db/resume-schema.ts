import { sql } from "drizzle-orm"
import {
  bigint,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import type { ResumeContent } from "../modules/resume/@types"
import {
  RESUME_ASSISTANCE_MODES,
  RESUME_GENERATION_FAILURES,
  RESUME_GENERATION_STATUSES,
  RESUME_KINDS,
  RESUME_LANGUAGES,
  RESUME_ORIGINS,
  RESUME_RENDER_FAILURES,
  RESUME_RENDER_STATUSES,
  RESUME_STAGES,
} from "../modules/resume/constants/resume"
import { RESUME_TEMPLATE_KEYS } from "../modules/resume/constants/templates"
import { user } from "./auth-schema"
import { professionalProfileVersion } from "./professional-profile-schema"

export const resumeKind = pgEnum("resume_kind", RESUME_KINDS)

export const resumeLanguage = pgEnum("resume_language", RESUME_LANGUAGES)

export const resumeAssistance = pgEnum("resume_assistance", RESUME_ASSISTANCE_MODES)

export const resumeOrigin = pgEnum("resume_origin", RESUME_ORIGINS)

export const resumeTemplateKey = pgEnum("resume_template_key", RESUME_TEMPLATE_KEYS)

export const resumeGenerationStatus = pgEnum("resume_generation_status", RESUME_GENERATION_STATUSES)

export const resumeGenerationFailure = pgEnum("resume_generation_failure", RESUME_GENERATION_FAILURES)

export const resumeStage = pgEnum("resume_stage", RESUME_STAGES)

export const resumeRenderStatus = pgEnum("resume_render_status", RESUME_RENDER_STATUSES)

export const resumeRenderFailure = pgEnum("resume_render_failure", RESUME_RENDER_FAILURES)

const sha256Check = (column: unknown) => sql`${column} ~ '^[0-9a-f]{64}$'`

export const resumeVersion = pgTable(
  "resume_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: resumeKind("kind").notNull(),
    version: integer("version").notNull(),
    parentVersionId: uuid("parent_version_id"),
    origin: resumeOrigin("origin").notNull(),
    assistance: resumeAssistance("assistance").notNull(),
    templateKey: resumeTemplateKey("template_key").notNull(),
    templateVersion: integer("template_version").notNull(),
    language: resumeLanguage("language").notNull(),
    profileVersionId: uuid("profile_version_id")
      .notNull()
      .references(() => professionalProfileVersion.id, { onDelete: "cascade" }),
    profileContentHash: text("profile_content_hash").notNull(),
    content: jsonb("content").$type<ResumeContent>().notNull(),
    contentHash: text("content_hash").notNull(),
    fingerprint: text("fingerprint"),
    rejectedProposals: integer("rejected_proposals").notNull().default(0),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      name: "resume_version_parent_version_id_fk",
      columns: [table.parentVersionId],
      foreignColumns: [table.id],
    }).onDelete("cascade"),
    unique("resume_version_sequence_unique").on(table.sequence),
    unique("resume_version_user_kind_version_unique").on(table.userId, table.kind, table.version),
    uniqueIndex("resume_version_user_fingerprint_unique")
      .on(table.userId, table.fingerprint)
      .where(sql`${table.fingerprint} is not null`),
    index("resume_version_user_kind_sequence_idx").on(table.userId, table.kind, table.sequence),
    check("resume_version_version_check", sql`${table.version} >= 1`),
    check("resume_version_template_version_check", sql`${table.templateVersion} >= 1`),
    check("resume_version_rejected_check", sql`${table.rejectedProposals} >= 0`),
    check("resume_version_content_hash_check", sha256Check(table.contentHash)),
    check("resume_version_profile_hash_check", sha256Check(table.profileContentHash)),
    check("resume_version_fingerprint_check", sql`${table.fingerprint} is null or ${sha256Check(table.fingerprint)}`),
    check("resume_version_content_check", sql`jsonb_typeof(${table.content}) = 'object'`),
    check(
      "resume_version_origin_check",
      sql`(${table.origin} = 'generated') = (${table.fingerprint} is not null) and (${table.origin} = 'edited') = (${table.parentVersionId} is not null)`,
    ),
  ],
)

export const resumeGeneration = pgTable(
  "resume_generation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: resumeKind("kind").notNull(),
    status: resumeGenerationStatus("status").notNull(),
    stage: resumeStage("stage").notNull(),
    templateKey: resumeTemplateKey("template_key").notNull(),
    templateVersion: integer("template_version").notNull(),
    language: resumeLanguage("language").notNull(),
    assistance: resumeAssistance("assistance").notNull(),
    fingerprint: text("fingerprint").notNull(),
    profileVersionId: uuid("profile_version_id")
      .notNull()
      .references(() => professionalProfileVersion.id, { onDelete: "cascade" }),
    holderName: text("holder_name"),
    resumeVersionId: uuid("resume_version_id").references(() => resumeVersion.id, { onDelete: "cascade" }),
    runId: text("run_id"),
    failure: resumeGenerationFailure("failure"),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("resume_generation_user_kind_active_unique")
      .on(table.userId, table.kind)
      .where(sql`${table.status} in ('queued', 'generating', 'rendering')`),
    index("resume_generation_user_created_idx").on(table.userId, table.createdAt),
    check("resume_generation_fingerprint_check", sha256Check(table.fingerprint)),
    check("resume_generation_outcome_check", sql`${table.status} <> 'ready' or ${table.resumeVersionId} is not null`),
    check("resume_generation_failure_check", sql`(${table.status} = 'failed') = (${table.failure} is not null)`),
  ],
)

export const resumeRender = pgTable(
  "resume_render",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    resumeVersionId: uuid("resume_version_id")
      .notNull()
      .references(() => resumeVersion.id, { onDelete: "cascade" }),
    renderFingerprint: text("render_fingerprint").notNull(),
    status: resumeRenderStatus("status").notNull(),
    fileKey: text("file_key"),
    fileHash: text("file_hash"),
    byteSize: integer("byte_size"),
    pageCount: integer("page_count"),
    runId: text("run_id"),
    failure: resumeRenderFailure("failure"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("resume_render_version_unique").on(table.resumeVersionId),
    index("resume_render_user_fingerprint_idx").on(table.userId, table.renderFingerprint),
    check("resume_render_fingerprint_check", sha256Check(table.renderFingerprint)),
    check(
      "resume_render_ready_check",
      sql`(${table.status} = 'ready') = (${table.fileKey} is not null and ${table.fileHash} is not null and ${table.byteSize} is not null and ${table.pageCount} is not null)`,
    ),
    check("resume_render_file_hash_check", sql`${table.fileHash} is null or ${sha256Check(table.fileHash)}`),
    check("resume_render_failure_check", sql`(${table.status} = 'failed') = (${table.failure} is not null)`),
  ],
)

export const resumeApproval = pgTable(
  "resume_approval",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: resumeKind("kind").notNull(),
    resumeVersionId: uuid("resume_version_id")
      .notNull()
      .references(() => resumeVersion.id, { onDelete: "cascade" }),
    contentHash: text("content_hash").notNull(),
    fileHash: text("file_hash").notNull(),
    profileVersionId: uuid("profile_version_id")
      .notNull()
      .references(() => professionalProfileVersion.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id"),
    approvedAt: timestamp("approved_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("resume_approval_sequence_unique").on(table.sequence),
    unique("resume_approval_version_unique").on(table.resumeVersionId),
    index("resume_approval_user_kind_sequence_idx").on(table.userId, table.kind, table.sequence),
    check("resume_approval_content_hash_check", sha256Check(table.contentHash)),
    check("resume_approval_file_hash_check", sha256Check(table.fileHash)),
  ],
)
