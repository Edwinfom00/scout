import { sql, type SQL } from "drizzle-orm"
import {
  bigint,
  check,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import type { FieldEvidence, OpportunityPlace } from "../modules/opportunity-index/@types"
import { discoverySource } from "./discovery-schema"

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector"
  },
})

export const opportunity = pgTable(
  "opportunity",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    version: integer("version").notNull().default(1),
    status: text("status").notNull().default("open"),
    title: text("title").notNull(),
    normalizedTitle: text("normalized_title").notNull(),
    titleKey: text("title_key").notNull(),
    organization: text("organization").notNull(),
    organizationKey: text("organization_key").notNull(),
    organizationWebsite: text("organization_website"),
    department: text("department"),
    descriptionText: text("description_text"),
    responsibilities: text("responsibilities").array().notNull().default(sql`'{}'::text[]`),
    requirements: text("requirements").array().notNull().default(sql`'{}'::text[]`),
    requiredSkills: text("required_skills").array().notNull().default(sql`'{}'::text[]`),
    preferredSkills: text("preferred_skills").array().notNull().default(sql`'{}'::text[]`),
    employmentType: text("employment_type"),
    seniority: text("seniority"),
    minimumYearsExperience: integer("minimum_years_experience"),
    workplaceMode: text("workplace_mode").notNull().default("unspecified"),
    places: jsonb("places").$type<OpportunityPlace[]>().notNull().default(sql`'[]'::jsonb`),
    countryCodes: text("country_codes").array().notNull().default(sql`'{}'::text[]`),
    remoteEligibleCountries: text("remote_eligible_countries").array().notNull().default(sql`'{}'::text[]`),
    salaryMinimum: numeric("salary_minimum", { precision: 14, scale: 2, mode: "number" }),
    salaryMaximum: numeric("salary_maximum", { precision: 14, scale: 2, mode: "number" }),
    salaryCurrency: text("salary_currency"),
    salaryPeriod: text("salary_period"),
    languages: text("languages").array().notNull().default(sql`'{}'::text[]`),
    education: text("education"),
    sponsorship: text("sponsorship").notNull().default("unknown"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    canonicalUrl: text("canonical_url").notNull(),
    applicationUrl: text("application_url").notNull(),
    contentHash: text("content_hash").notNull(),
    descriptionFingerprint: text("description_fingerprint"),
    identityKey: text("identity_key").notNull(),
    fieldEvidence: jsonb("field_evidence").$type<FieldEvidence>().notNull(),
    confidence: real("confidence").notNull(),
    verification: text("verification").notNull().default("verified"),
    factSourceRecordId: uuid("fact_source_record_id").notNull(),
    normalizationVersion: text("normalization_version").notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).defaultNow().notNull(),
    lastObservedAt: timestamp("last_observed_at", { withTimezone: true }).defaultNow().notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`setweight(to_tsvector('simple', coalesce(${opportunity.title}, '')), 'A') || setweight(to_tsvector('simple', coalesce(${opportunity.organization}, '')), 'B') || setweight(to_tsvector('simple', left(coalesce(${opportunity.descriptionText}, ''), 20000)), 'C')`,
    ),
  },
  (table) => [
    unique("opportunity_sequence_unique").on(table.sequence),
    index("opportunity_status_sequence_idx").on(table.status, table.sequence),
    index("opportunity_organization_idx").on(table.organizationKey, table.identityKey),
    index("opportunity_fingerprint_idx").on(table.organizationKey, table.descriptionFingerprint),
    index("opportunity_canonical_url_idx").on(table.canonicalUrl),
    index("opportunity_application_url_idx").on(table.applicationUrl),
    index("opportunity_title_idx").on(table.normalizedTitle),
    index("opportunity_published_idx").on(table.publishedAt),
    index("opportunity_observed_idx").on(table.lastObservedAt),
    index("opportunity_country_codes_idx").using("gin", table.countryCodes),
    index("opportunity_search_idx").using("gin", table.searchVector),
    check("opportunity_status_check", sql`${table.status} in ('open', 'closed')`),
    check("opportunity_version_check", sql`${table.version} >= 1`),
    check(
      "opportunity_workplace_check",
      sql`${table.workplaceMode} in ('onsite', 'hybrid', 'remote', 'unspecified')`,
    ),
    check("opportunity_sponsorship_check", sql`${table.sponsorship} in ('offered', 'not_offered', 'unknown')`),
    check("opportunity_verification_check", sql`${table.verification} in ('verified', 'partial', 'unverified')`),
    check("opportunity_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
    check("opportunity_identity_key_check", sql`${table.identityKey} ~ '^[0-9a-f]{64}$'`),
    check("opportunity_salary_currency_check", sql`${table.salaryCurrency} is null or ${table.salaryCurrency} ~ '^[A-Z]{3}$'`),
    check("opportunity_confidence_check", sql`${table.confidence} between 0 and 1`),
  ],
)

export const opportunitySourceRecord = pgTable(
  "opportunity_source_record",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: text("source_id")
      .notNull()
      .references(() => discoverySource.id, { onDelete: "cascade" }),
    listingKey: text("listing_key").notNull(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunity.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("open"),
    sourceUrl: text("source_url").notNull(),
    applicationUrl: text("application_url").notNull(),
    contentHash: text("content_hash").notNull(),
    normalized: jsonb("normalized").notNull(),
    raw: jsonb("raw").notNull(),
    linkRule: text("link_rule").notNull(),
    rulesVersion: text("rules_version").notNull(),
    normalizationVersion: text("normalization_version").notNull(),
    lastSyncRunId: uuid("last_sync_run_id"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).defaultNow().notNull(),
    lastObservedAt: timestamp("last_observed_at", { withTimezone: true }).defaultNow().notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (table) => [
    unique("opportunity_source_record_listing_unique").on(table.sourceId, table.listingKey),
    index("opportunity_source_record_opportunity_idx").on(table.opportunityId),
    index("opportunity_source_record_status_idx").on(table.sourceId, table.status),
    check("opportunity_source_record_status_check", sql`${table.status} in ('open', 'closed')`),
    check(
      "opportunity_source_record_link_rule_check",
      sql`${table.linkRule} in ('source_listing', 'canonical_url', 'cross_source_identity', 'content_fingerprint', 'new_opportunity')`,
    ),
    check("opportunity_source_record_content_hash_check", sql`${table.contentHash} ~ '^[0-9a-f]{64}$'`),
  ],
)
