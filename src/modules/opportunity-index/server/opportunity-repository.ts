import "server-only"
import { and, asc, desc, eq, gt, gte, inArray, isNull, or, sql, type SQL } from "drizzle-orm"
import type { Database } from "@/db"
import { opportunity, opportunitySourceRecord } from "@/db/opportunity-index-schema"
import type {
  FreshnessState,
  IndexStatistics,
  LinkRule,
  OpportunityEmploymentType,
  OpportunityPayPeriod,
  OpportunitySeniority,
  OpportunitySponsorship,
  OpportunityStatus,
  OpportunityWorkplaceMode,
  PublishedOpportunity,
  PublishedPage,
  PublishedSearch,
  SourceSummary,
  VerificationState,
} from "@/modules/opportunity-index/@types"
import { FRESHNESS_STATES, SEARCH_LIMITS } from "@/modules/opportunity-index/constants/opportunity"
import { deriveFreshness, freshnessCutoffs } from "@/modules/opportunity-index/server/freshness"
import { buildAllWordsQuery, buildAnyTermQuery } from "@/modules/opportunity-index/server/lexical-query"
import { provenanceOf } from "@/modules/opportunity-index/server/provenance"

type OpportunityRow = typeof opportunity.$inferSelect

export type CandidateQuery = {
  afterSequence: number
  limit: number
  anyTerms: readonly string[]
  countryCodes: readonly string[]
  includeRemote: boolean
  excludedOrganizationKeys: readonly string[]
  opportunityIds?: readonly string[]
}

export type OpportunityReadRepository = {
  get(opportunityId: string, now: Date): Promise<PublishedOpportunity | null>
  getMany(opportunityIds: readonly string[], now: Date): Promise<PublishedOpportunity[]>
  search(criteria: PublishedSearch, now: Date): Promise<PublishedPage>
  candidates(query: CandidateQuery, now: Date): Promise<PublishedPage>
  statistics(now: Date): Promise<IndexStatistics>
}

function toSource(row: typeof opportunitySourceRecord.$inferSelect): SourceSummary {
  return {
    sourceId: row.sourceId,
    provenance: provenanceOf(row.sourceId),
    listingKey: row.listingKey,
    sourceUrl: row.sourceUrl,
    applicationUrl: row.applicationUrl,
    status: row.status === "closed" ? "closed" : "open",
    linkRule: row.linkRule as LinkRule,
    firstSeenAt: row.firstSeenAt,
    lastObservedAt: row.lastObservedAt,
  }
}

export function toPublished(row: OpportunityRow, sources: readonly SourceSummary[], now: Date): PublishedOpportunity {
  const status = row.status as OpportunityStatus
  return {
    opportunityId: row.id,
    sequence: row.sequence,
    version: row.version,
    status,
    freshness: deriveFreshness({ status, lastObservedAt: row.lastObservedAt, expiresAt: row.expiresAt, now }),
    verification: row.verification as VerificationState,
    facts: {
      canonicalUrl: row.canonicalUrl,
      applicationUrl: row.applicationUrl,
      title: row.title,
      normalizedTitle: row.normalizedTitle,
      titleKey: row.titleKey,
      organization: row.organization,
      organizationKey: row.organizationKey,
      organizationWebsite: row.organizationWebsite,
      department: row.department,
      descriptionText: row.descriptionText,
      responsibilities: row.responsibilities,
      requirements: row.requirements,
      requiredSkills: row.requiredSkills,
      preferredSkills: row.preferredSkills,
      employmentType: row.employmentType as OpportunityEmploymentType | null,
      seniority: row.seniority as OpportunitySeniority | null,
      minimumYearsExperience: row.minimumYearsExperience,
      workplaceMode: row.workplaceMode as OpportunityWorkplaceMode,
      places: row.places,
      countryCodes: row.countryCodes,
      remoteEligibleCountries: row.remoteEligibleCountries,
      salary:
        row.salaryCurrency === null
          ? null
          : {
              minimum: row.salaryMinimum,
              maximum: row.salaryMaximum,
              currency: row.salaryCurrency,
              period: row.salaryPeriod as OpportunityPayPeriod | null,
            },
      languages: row.languages,
      education: row.education,
      sponsorship: row.sponsorship as OpportunitySponsorship,
      publishedAt: row.publishedAt,
      sourceUpdatedAt: row.sourceUpdatedAt,
      expiresAt: row.expiresAt,
      fieldEvidence: row.fieldEvidence,
      confidence: row.confidence,
      descriptionFingerprint: row.descriptionFingerprint,
    },
    sources,
    firstSeenAt: row.firstSeenAt,
    lastObservedAt: row.lastObservedAt,
    closedAt: row.closedAt,
  }
}

function freshnessCondition(states: readonly FreshnessState[], now: Date): SQL | undefined {
  if (states.length === 0 || states.length === FRESHNESS_STATES.length) return undefined
  const { currentAfter, agingAfter } = freshnessCutoffs(now)
  const notExpired = and(eq(opportunity.status, "open"), or(isNull(opportunity.expiresAt), gt(opportunity.expiresAt, now)))
  const parts: SQL[] = []
  if (states.includes("current")) parts.push(and(notExpired, gte(opportunity.lastObservedAt, currentAfter)) as SQL)
  if (states.includes("aging"))
    parts.push(and(notExpired, sql`${opportunity.lastObservedAt} < ${currentAfter.toISOString()}::timestamptz`, gte(opportunity.lastObservedAt, agingAfter)) as SQL)
  if (states.includes("stale")) parts.push(and(notExpired, sql`${opportunity.lastObservedAt} < ${agingAfter.toISOString()}::timestamptz`) as SQL)
  if (states.includes("expired")) parts.push(or(eq(opportunity.status, "closed"), sql`${opportunity.expiresAt} <= ${now.toISOString()}::timestamptz`) as SQL)
  return or(...parts)
}

function geographyCondition(countryCodes: readonly string[], includeRemote: boolean): SQL | undefined {
  if (countryCodes.length === 0) return undefined
  const codes = sql`array[${sql.join(countryCodes.map((code) => sql`${code}`), sql`, `)}]::text[]`
  const physical = sql`${opportunity.countryCodes} && ${codes}`
  if (!includeRemote) return physical
  return or(physical, and(eq(opportunity.workplaceMode, "remote"), sql`cardinality(${opportunity.remoteEligibleCountries}) = 0`)) as SQL
}

export function createOpportunityReadRepository(db: Database): OpportunityReadRepository {
  async function sourcesFor(ids: readonly string[]) {
    const map = new Map<string, SourceSummary[]>()
    if (ids.length === 0) return map
    const rows = await db
      .select()
      .from(opportunitySourceRecord)
      .where(inArray(opportunitySourceRecord.opportunityId, [...ids]))
      .orderBy(asc(opportunitySourceRecord.firstSeenAt))
    for (const row of rows) {
      const list = map.get(row.opportunityId) ?? []
      list.push(toSource(row))
      map.set(row.opportunityId, list)
    }
    return map
  }

  async function page(where: SQL | undefined, limit: number, now: Date, order: "sequence" | "rank" = "sequence", rankQuery?: string): Promise<PublishedPage> {
    const bounded = Math.min(Math.max(1, limit), SEARCH_LIMITS.maxPageSize)
    const rows = await db
      .select()
      .from(opportunity)
      .where(where)
      .orderBy(
        ...(order === "rank" && rankQuery
          ? [desc(sql`ts_rank(${opportunity.searchVector}, to_tsquery('simple', ${rankQuery}))`), asc(opportunity.sequence)]
          : [asc(opportunity.sequence)]),
      )
      .limit(bounded + 1)
    const items = rows.slice(0, bounded)
    const sources = await sourcesFor(items.map((row) => row.id))
    return {
      items: items.map((row) => toPublished(row, sources.get(row.id) ?? [], now)),
      nextSequence: rows.length > bounded ? (items.at(-1)?.sequence ?? null) : null,
    }
  }

  return {
    async get(opportunityId, now) {
      const [row] = await db.select().from(opportunity).where(eq(opportunity.id, opportunityId)).limit(1)
      if (!row) return null
      const sources = await sourcesFor([row.id])
      return toPublished(row, sources.get(row.id) ?? [], now)
    },

    async getMany(opportunityIds, now) {
      if (opportunityIds.length === 0) return []
      const rows = await db.select().from(opportunity).where(inArray(opportunity.id, [...opportunityIds]))
      const sources = await sourcesFor(rows.map((row) => row.id))
      return rows.map((row) => toPublished(row, sources.get(row.id) ?? [], now))
    },

    async search(criteria, now) {
      const textQuery = criteria.query ? buildAllWordsQuery(criteria.query) : null
      const conditions: (SQL | undefined)[] = [
        gt(opportunity.sequence, criteria.afterSequence),
        freshnessCondition(criteria.freshness, now),
        geographyCondition(criteria.countryCodes, criteria.includeRemote),
        criteria.workplaceModes.length > 0 ? inArray(opportunity.workplaceMode, [...criteria.workplaceModes]) : undefined,
        criteria.employmentTypes.length > 0 ? inArray(opportunity.employmentType, [...criteria.employmentTypes]) : undefined,
        criteria.publishedAfter ? gte(opportunity.publishedAt, criteria.publishedAfter) : undefined,
        textQuery ? sql`${opportunity.searchVector} @@ to_tsquery('simple', ${textQuery})` : undefined,
      ]
      return page(and(...conditions), criteria.limit, now)
    },

    async candidates(query, now) {
      const anyQuery = buildAnyTermQuery(query.anyTerms)
      const { agingAfter } = freshnessCutoffs(now)
      const conditions: (SQL | undefined)[] = [
        eq(opportunity.status, "open"),
        gt(opportunity.sequence, query.afterSequence),
        gte(opportunity.lastObservedAt, agingAfter),
        or(isNull(opportunity.expiresAt), gt(opportunity.expiresAt, now)),
        geographyCondition(query.countryCodes, query.includeRemote),
        query.excludedOrganizationKeys.length > 0
          ? sql`${opportunity.organizationKey} <> all(array[${sql.join(query.excludedOrganizationKeys.map((key) => sql`${key}`), sql`, `)}]::text[])`
          : undefined,
        anyQuery ? sql`${opportunity.searchVector} @@ to_tsquery('simple', ${anyQuery})` : undefined,
        query.opportunityIds ? inArray(opportunity.id, [...query.opportunityIds]) : undefined,
      ]
      return page(and(...conditions), query.limit, now)
    },

    async statistics(now) {
      const { currentAfter, agingAfter } = freshnessCutoffs(now)
      const [row] = await db
        .select({
          open: sql<number>`count(*) filter (where ${opportunity.status} = 'open')::int`,
          closed: sql<number>`count(*) filter (where ${opportunity.status} = 'closed')::int`,
          current: sql<number>`count(*) filter (where ${opportunity.status} = 'open' and ${opportunity.lastObservedAt} >= ${currentAfter.toISOString()}::timestamptz and (${opportunity.expiresAt} is null or ${opportunity.expiresAt} > ${now.toISOString()}::timestamptz))::int`,
          aging: sql<number>`count(*) filter (where ${opportunity.status} = 'open' and ${opportunity.lastObservedAt} < ${currentAfter.toISOString()}::timestamptz and ${opportunity.lastObservedAt} >= ${agingAfter.toISOString()}::timestamptz and (${opportunity.expiresAt} is null or ${opportunity.expiresAt} > ${now.toISOString()}::timestamptz))::int`,
          stale: sql<number>`count(*) filter (where ${opportunity.status} = 'open' and ${opportunity.lastObservedAt} < ${agingAfter.toISOString()}::timestamptz and (${opportunity.expiresAt} is null or ${opportunity.expiresAt} > ${now.toISOString()}::timestamptz))::int`,
        })
        .from(opportunity)
      const [records] = await db
        .select({
          total: sql<number>`count(*)::int`,
          linked: sql<number>`count(*) filter (where ${opportunitySourceRecord.linkRule} in ('canonical_url', 'cross_source_identity', 'content_fingerprint'))::int`,
        })
        .from(opportunitySourceRecord)
      const open = row?.open ?? 0
      const closed = row?.closed ?? 0
      const current = row?.current ?? 0
      const aging = row?.aging ?? 0
      const stale = row?.stale ?? 0
      return {
        openOpportunities: open,
        closedOpportunities: closed,
        sourceRecords: records?.total ?? 0,
        linkedDuplicates: records?.linked ?? 0,
        byFreshness: { current, aging, stale, expired: closed + Math.max(0, open - current - aging - stale) },
      }
    },
  }
}
