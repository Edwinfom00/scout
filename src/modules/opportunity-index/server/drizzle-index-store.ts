import "server-only"
import { randomUUID } from "node:crypto"
import { and, eq, inArray, notInArray, or, sql } from "drizzle-orm"
import type { TransactionalDatabase } from "@/db/transactional"
import { opportunity, opportunitySourceRecord } from "@/db/opportunity-index-schema"
import type { CanonicalCandidate, NormalizedListing } from "@/modules/opportunity-index/@types"
import { CANONICALIZATION_RULES_VERSION } from "@/modules/opportunity-index/constants/opportunity"
import { decideCanonical } from "@/modules/opportunity-index/server/canonicalize"
import type { OpportunityIndexStore } from "@/modules/opportunity-index/server/index-store"

const CHUNK = 500

function chunks<T>(values: readonly T[], size = CHUNK): T[][] {
  const result: T[][] = []
  for (let index = 0; index < values.length; index += size) result.push(values.slice(index, index + size))
  return result
}

export function toOpportunityFacts(listing: NormalizedListing) {
  return {
    title: listing.title,
    normalizedTitle: listing.normalizedTitle,
    titleKey: listing.titleKey,
    organization: listing.organization,
    organizationKey: listing.organizationKey,
    organizationWebsite: listing.organizationWebsite,
    department: listing.department,
    descriptionText: listing.descriptionText,
    responsibilities: [...listing.responsibilities],
    requirements: [...listing.requirements],
    requiredSkills: [...listing.requiredSkills],
    preferredSkills: [...listing.preferredSkills],
    employmentType: listing.employmentType,
    seniority: listing.seniority,
    minimumYearsExperience: listing.minimumYearsExperience,
    workplaceMode: listing.workplaceMode,
    places: [...listing.places],
    countryCodes: [...listing.countryCodes],
    remoteEligibleCountries: [...listing.remoteEligibleCountries],
    salaryMinimum: listing.salary?.minimum ?? null,
    salaryMaximum: listing.salary?.maximum ?? null,
    salaryCurrency: listing.salary?.currency ?? null,
    salaryPeriod: listing.salary?.period ?? null,
    languages: [...listing.languages],
    education: listing.education,
    sponsorship: listing.sponsorship,
    publishedAt: listing.publishedAt,
    sourceUpdatedAt: listing.sourceUpdatedAt,
    expiresAt: listing.expiresAt,
    canonicalUrl: listing.canonicalUrl,
    applicationUrl: listing.applicationUrl,
    contentHash: listing.contentHash,
    descriptionFingerprint: listing.descriptionFingerprint,
    identityKey: listing.identityKey,
    fieldEvidence: listing.fieldEvidence,
    confidence: listing.confidence,
    normalizationVersion: listing.normalizationVersion,
  }
}

export function createDrizzleIndexStore(db: TransactionalDatabase): OpportunityIndexStore {
  return {
    async findSourceRecords(sourceId, listingKeys) {
      const found = []
      for (const keys of chunks(listingKeys)) {
        if (keys.length === 0) continue
        const rows = await db
          .select({
            id: opportunitySourceRecord.id,
            listingKey: opportunitySourceRecord.listingKey,
            opportunityId: opportunitySourceRecord.opportunityId,
            contentHash: opportunitySourceRecord.contentHash,
            status: opportunitySourceRecord.status,
          })
          .from(opportunitySourceRecord)
          .where(and(eq(opportunitySourceRecord.sourceId, sourceId), inArray(opportunitySourceRecord.listingKey, keys)))
        found.push(...rows.map((row) => ({ ...row, status: row.status === "closed" ? ("closed" as const) : ("open" as const) })))
      }
      return found
    },

    async touchObserved({ syncRunId, records, observedAt }) {
      for (const batch of chunks(records)) {
        if (batch.length === 0) continue
        await db.transaction(async (tx) => {
          await tx
            .update(opportunitySourceRecord)
            .set({ lastObservedAt: observedAt, lastSyncRunId: syncRunId })
            .where(inArray(opportunitySourceRecord.id, batch.map((record) => record.id)))
          await tx
            .update(opportunity)
            .set({ lastObservedAt: sql`greatest(${opportunity.lastObservedAt}, ${observedAt.toISOString()}::timestamptz)` })
            .where(inArray(opportunity.id, [...new Set(batch.map((record) => record.opportunityId))]))
        })
      }
    },

    async ingestListing({ sourceId, syncRunId, listing, raw, observedAt }) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`opportunity:${listing.organizationKey}`}, 0))`)

        const [existing] = await tx
          .select({ id: opportunitySourceRecord.id, opportunityId: opportunitySourceRecord.opportunityId })
          .from(opportunitySourceRecord)
          .where(and(eq(opportunitySourceRecord.sourceId, sourceId), eq(opportunitySourceRecord.listingKey, listing.listingKey)))
          .for("update")

        const urls = [...new Set([listing.canonicalUrl, listing.applicationUrl])]
        const identityConditions = [eq(opportunity.identityKey, listing.identityKey)]
        if (listing.descriptionFingerprint !== null) identityConditions.push(eq(opportunity.descriptionFingerprint, listing.descriptionFingerprint))
        const candidateRows =
          existing === undefined
            ? await tx
                .select({
                  opportunityId: opportunity.id,
                  sequence: opportunity.sequence,
                  canonicalUrl: opportunity.canonicalUrl,
                  applicationUrl: opportunity.applicationUrl,
                  organizationKey: opportunity.organizationKey,
                  titleKey: opportunity.titleKey,
                  countryCodes: opportunity.countryCodes,
                  identityKey: opportunity.identityKey,
                  descriptionFingerprint: opportunity.descriptionFingerprint,
                  sourceIds: sql<string[]>`coalesce((select array_agg(distinct r.source_id) from opportunity_source_record r where r.opportunity_id = ${opportunity.id}), '{}'::text[])`,
                })
                .from(opportunity)
                .where(
                  or(
                    inArray(opportunity.canonicalUrl, urls),
                    inArray(opportunity.applicationUrl, urls),
                    and(eq(opportunity.organizationKey, listing.organizationKey), or(...identityConditions)),
                  ),
                )
                .limit(50)
            : []
        const candidates: CanonicalCandidate[] = candidateRows

        const decision = decideCanonical({
          sourceId,
          listing,
          existingOpportunityId: existing?.opportunityId ?? null,
          candidates,
        })
        const recordId = existing?.id ?? randomUUID()
        const facts = toOpportunityFacts(listing)
        let opportunityId: string
        let createdOpportunity = false
        let reopened = false
        let factsChanged = false

        if (decision.kind === "create") {
          const [created] = await tx
            .insert(opportunity)
            .values({ ...facts, factSourceRecordId: recordId, firstSeenAt: observedAt, lastObservedAt: observedAt, updatedAt: observedAt })
            .returning({ id: opportunity.id })
          opportunityId = created.id
          createdOpportunity = true
          factsChanged = true
        } else {
          opportunityId = decision.opportunityId
          const [current] = await tx
            .select({
              status: opportunity.status,
              contentHash: opportunity.contentHash,
              confidence: opportunity.confidence,
              factSourceRecordId: opportunity.factSourceRecordId,
            })
            .from(opportunity)
            .where(eq(opportunity.id, opportunityId))
            .for("update")
          const providesFacts = current.factSourceRecordId === recordId || listing.confidence > current.confidence
          factsChanged = providesFacts && current.contentHash !== listing.contentHash
          reopened = current.status === "closed"
          await tx
            .update(opportunity)
            .set({
              ...(providesFacts ? { ...facts, factSourceRecordId: recordId } : {}),
              status: "open",
              closedAt: null,
              lastObservedAt: sql`greatest(${opportunity.lastObservedAt}, ${observedAt.toISOString()}::timestamptz)`,
              version: factsChanged || reopened ? sql`${opportunity.version} + 1` : opportunity.version,
              updatedAt: factsChanged || reopened ? observedAt : opportunity.updatedAt,
            })
            .where(eq(opportunity.id, opportunityId))
        }

        await tx
          .insert(opportunitySourceRecord)
          .values({
            id: recordId,
            sourceId,
            listingKey: listing.listingKey,
            opportunityId,
            status: "open",
            sourceUrl: listing.sourceUrl,
            applicationUrl: listing.applicationUrl,
            contentHash: listing.contentHash,
            normalized: listing,
            raw,
            linkRule: decision.rule,
            rulesVersion: CANONICALIZATION_RULES_VERSION,
            normalizationVersion: listing.normalizationVersion,
            lastSyncRunId: syncRunId,
            firstSeenAt: observedAt,
            lastObservedAt: observedAt,
          })
          .onConflictDoUpdate({
            target: [opportunitySourceRecord.sourceId, opportunitySourceRecord.listingKey],
            set: {
              status: "open",
              closedAt: null,
              sourceUrl: listing.sourceUrl,
              applicationUrl: listing.applicationUrl,
              contentHash: listing.contentHash,
              normalized: listing,
              raw,
              normalizationVersion: listing.normalizationVersion,
              lastSyncRunId: syncRunId,
              lastObservedAt: observedAt,
            },
          })

        return { opportunityId, rule: decision.rule, createdOpportunity, reopened, factsChanged }
      })
    },

    async closeMissing({ sourceId, seenListingKeys, observedAt }) {
      return db.transaction(async (tx) => {
        const conditions = [eq(opportunitySourceRecord.sourceId, sourceId), eq(opportunitySourceRecord.status, "open")]
        if (seenListingKeys.length > 0) conditions.push(notInArray(opportunitySourceRecord.listingKey, [...seenListingKeys]))
        const closed = await tx
          .update(opportunitySourceRecord)
          .set({ status: "closed", closedAt: observedAt })
          .where(and(...conditions))
          .returning({ opportunityId: opportunitySourceRecord.opportunityId })
        const affected = [...new Set(closed.map((row) => row.opportunityId))]
        let closedOpportunities = 0
        for (const ids of chunks(affected)) {
          const rows = await tx
            .update(opportunity)
            .set({ status: "closed", closedAt: observedAt, version: sql`${opportunity.version} + 1`, updatedAt: observedAt })
            .where(
              and(
                inArray(opportunity.id, ids),
                eq(opportunity.status, "open"),
                sql`not exists (select 1 from opportunity_source_record r where r.opportunity_id = ${opportunity.id} and r.status = 'open')`,
              ),
            )
            .returning({ id: opportunity.id })
          closedOpportunities += rows.length
        }
        return { closedRecords: closed.length, closedOpportunities }
      })
    },

    async countOpenRecords(sourceId) {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(opportunitySourceRecord)
        .where(and(eq(opportunitySourceRecord.sourceId, sourceId), eq(opportunitySourceRecord.status, "open")))
      return row?.count ?? 0
    },
  }
}
