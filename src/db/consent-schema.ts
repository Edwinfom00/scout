import { sql } from "drizzle-orm"
import {
  bigint,
  check,
  foreignKey,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import type {
  AiProcessingProviderDisclosure,
  AiProcessingPurpose,
} from "../modules/consent/@types"
import {
  ACCEPTANCE_CAPTURE_METHODS,
  AI_PROCESSING_DECISIONS,
  LEGAL_DOCUMENT_KINDS,
  LEGAL_DOCUMENT_LANGUAGES,
  LEGAL_DOCUMENT_STATUSES,
  REVOCATION_ACTORS,
  REVOCATION_REASONS,
} from "../modules/consent/constants/consent"
import { user } from "./auth-schema"

export const legalDocumentKind = pgEnum("legal_document_kind", LEGAL_DOCUMENT_KINDS)

export const legalDocumentStatus = pgEnum("legal_document_status", LEGAL_DOCUMENT_STATUSES)

export const legalDocumentLanguage = pgEnum("legal_document_language", LEGAL_DOCUMENT_LANGUAGES)

export const acceptanceCaptureMethod = pgEnum(
  "acceptance_capture_method",
  ACCEPTANCE_CAPTURE_METHODS,
)

export const revocationActor = pgEnum("revocation_actor", REVOCATION_ACTORS)

export const revocationReason = pgEnum("revocation_reason", REVOCATION_REASONS)

export const aiProcessingDecision = pgEnum("ai_processing_decision", AI_PROCESSING_DECISIONS)

export const legalAcceptance = pgTable(
  "legal_acceptance",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    documentKind: legalDocumentKind("document_kind").notNull(),
    documentVersion: text("document_version").notNull(),
    documentStatus: legalDocumentStatus("document_status").notNull(),
    documentLanguage: legalDocumentLanguage("document_language").notNull(),
    contentHash: text("content_hash").notNull(),
    acknowledgedSectionIds: text("acknowledged_section_ids").array().notNull(),
    captureMethod: acceptanceCaptureMethod("capture_method").notNull(),
    sessionId: uuid("session_id"),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("legal_acceptance_sequence_unique").on(table.sequence),
    unique("legal_acceptance_id_user_unique").on(table.id, table.userId),
    index("legal_acceptance_user_kind_sequence_idx").on(
      table.userId,
      table.documentKind,
      table.sequence,
    ),
    check("legal_acceptance_content_hash_check", sql`${table.contentHash} ~ '^[a-f0-9]{64}$'`),
    check(
      "legal_acceptance_document_version_check",
      sql`char_length(${table.documentVersion}) between 1 and 32`,
    ),
  ],
)

export const legalAcceptanceRevocation = pgTable(
  "legal_acceptance_revocation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    acceptanceId: uuid("acceptance_id").notNull(),
    userId: uuid("user_id").notNull(),
    actor: revocationActor("actor").notNull(),
    reason: revocationReason("reason").notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("legal_acceptance_revocation_acceptance_unique").on(table.acceptanceId),
    foreignKey({
      name: "legal_acceptance_revocation_acceptance_user_fk",
      columns: [table.acceptanceId, table.userId],
      foreignColumns: [legalAcceptance.id, legalAcceptance.userId],
    }).onDelete("restrict"),
    index("legal_acceptance_revocation_user_idx").on(table.userId),
  ],
)

export const aiProcessingConsentDecision = pgTable(
  "ai_processing_consent_decision",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    noticeVersion: text("notice_version").notNull(),
    noticeStatus: legalDocumentStatus("notice_status").notNull(),
    noticeLanguage: legalDocumentLanguage("notice_language").notNull(),
    noticeContentHash: text("notice_content_hash").notNull(),
    providersDisclosed: jsonb("providers_disclosed")
      .$type<readonly AiProcessingProviderDisclosure[]>()
      .notNull(),
    purposes: text("purposes").array().$type<AiProcessingPurpose[]>().notNull(),
    decision: aiProcessingDecision("decision").notNull(),
    captureMethod: acceptanceCaptureMethod("capture_method").notNull(),
    sessionId: uuid("session_id"),
    decidedAt: timestamp("decided_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("ai_processing_consent_decision_sequence_unique").on(table.sequence),
    index("ai_processing_consent_decision_user_sequence_idx").on(table.userId, table.sequence),
    check(
      "ai_processing_consent_decision_content_hash_check",
      sql`${table.noticeContentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ai_processing_consent_decision_notice_version_check",
      sql`char_length(${table.noticeVersion}) between 1 and 32`,
    ),
    check(
      "ai_processing_consent_decision_providers_check",
      sql`jsonb_typeof(${table.providersDisclosed}) = 'array' and jsonb_array_length(${table.providersDisclosed}) > 0`,
    ),
  ],
)
