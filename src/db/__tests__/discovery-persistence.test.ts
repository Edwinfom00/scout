import { randomUUID } from "node:crypto"
import { fileURLToPath } from "node:url"
import { sql } from "drizzle-orm"
import { migrate } from "drizzle-orm/neon-serverless/migrator"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createDatabaseFor, type Database } from "@/db"
import { user } from "@/db/auth-schema"
import { discoverySource } from "@/db/discovery-schema"
import { createTransactionalDbFor, type TransactionalDatabase } from "@/db/transactional"
import { createBudgetService } from "@/modules/budget/server/budget-service"
import { createDrizzleBudgetStore } from "@/modules/budget/server/drizzle-budget-store"
import { createDrizzleMatchingStore } from "@/modules/matching/server/drizzle-matching-store"
import { evaluateOpportunity } from "@/modules/matching/server/evaluate"
import { facetsOf } from "@/modules/matching/server/search-service"
import { matchProfile } from "@/modules/matching/server/__tests__/fixtures"
import { createDrizzleIndexStore } from "@/modules/opportunity-index/server/drizzle-index-store"
import { createIngestService } from "@/modules/opportunity-index/server/ingest-service"
import { createOpportunityReadRepository } from "@/modules/opportunity-index/server/opportunity-repository"
import { NOW, createFixtureResolver, labelLocation, listing } from "@/modules/opportunity-index/server/__tests__/fixtures"

const url = process.env.SCOUT_TEST_DATABASE_URL

const MIGRATIONS = fileURLToPath(new URL("../../../drizzle", import.meta.url))

describe.skipIf(!url)("discovery persistence against PostgreSQL", () => {
  let tx: TransactionalDatabase
  let db: Database
  const suffix = randomUUID().slice(0, 8)
  const greenhouse = `ats:greenhouse:it${suffix}`
  const lever = `ats:lever:it${suffix}`
  const alice = randomUUID()
  const bob = randomUUID()

  beforeAll(async () => {
    tx = createTransactionalDbFor(url as string)
    db = createDatabaseFor(url as string)
    await migrate(tx, { migrationsFolder: MIGRATIONS })
    await db.insert(discoverySource).values(
      [greenhouse, lever].map((id) => ({
        id,
        adapterKey: id.split(":")[1],
        adapterVersion: "test",
        boardToken: `it${suffix}`,
        organizationName: "Northwind",
        catalogVersion: "test",
        policyVersion: "source-policy.1",
      })),
    )
    await db.insert(user).values([
      { id: alice, name: "Synthetic A", email: `a-${suffix}@example.test` },
      { id: bob, name: "Synthetic B", email: `b-${suffix}@example.test` },
    ])
  }, 120_000)

  afterAll(async () => {
    await db?.delete(user).where(sql`${user.id} in (${alice}, ${bob})`)
    await db?.delete(discoverySource).where(sql`${discoverySource.id} in (${greenhouse}, ${lever})`)
  })

  it("creates one canonical opportunity when two sources ingest the same opening concurrently", async () => {
    const service = createIngestService({ store: createDrizzleIndexStore(tx), resolver: createFixtureResolver() })
    const organization = `Northwind ${suffix}`
    const first = listing({ organization, listingKey: `gh-${suffix}`, sourceUrl: `https://boards.greenhouse.io/it/jobs/${suffix}` })
    const second = listing({ organization, listingKey: `lv-${suffix}`, sourceUrl: `https://jobs.lever.co/it/${suffix}` })
    await Promise.all([
      service.ingest({ sourceId: greenhouse, syncRunId: randomUUID(), observedAt: NOW, listings: [first], complete: false }),
      service.ingest({ sourceId: lever, syncRunId: randomUUID(), observedAt: NOW, listings: [second], complete: false }),
    ])
    const rows = await db.execute<{ opportunities: number; records: number }>(sql`
      select count(distinct o.id)::int as opportunities, count(r.id)::int as records
      from opportunity o join opportunity_source_record r on r.opportunity_id = o.id
      where o.organization = ${organization}
    `)
    expect(rows.rows[0]).toEqual({ opportunities: 1, records: 2 })
  })

  it("never duplicates a source record when the same listing is ingested twice at once", async () => {
    const service = createIngestService({ store: createDrizzleIndexStore(tx), resolver: createFixtureResolver() })
    const organization = `Contoso ${suffix}`
    const value = listing({ organization, listingKey: `dup-${suffix}`, sourceUrl: `https://boards.greenhouse.io/it/jobs/dup-${suffix}` })
    await Promise.all([1, 2, 3].map(() => service.ingest({ sourceId: greenhouse, syncRunId: randomUUID(), observedAt: NOW, listings: [value], complete: false })))
    const rows = await db.execute<{ records: number }>(sql`select count(*)::int as records from opportunity_source_record where listing_key = ${`dup-${suffix}`}`)
    expect(rows.rows[0].records).toBe(1)
  })

  it("finds candidates through full-text search and geographic prefilters", async () => {
    const reads = createOpportunityReadRepository(db)
    const page = await reads.candidates(
      { afterSequence: 0, limit: 50, anyTerms: ["Product Designer"], countryCodes: ["FR"], includeRemote: true, excludedOrganizationKeys: [] },
      NOW,
    )
    expect(page.items.some((item) => item.facts.organization === `Northwind ${suffix}`)).toBe(true)
    const none = await reads.candidates(
      { afterSequence: 0, limit: 50, anyTerms: ["Underwater Welder"], countryCodes: ["FR"], includeRemote: false, excludedOrganizationKeys: [] },
      NOW,
    )
    expect(none.items.some((item) => item.facts.organization === `Northwind ${suffix}`)).toBe(false)
  })

  it("closes listings missing from a complete response and keeps both sightings inspectable", async () => {
    const service = createIngestService({ store: createDrizzleIndexStore(tx), resolver: createFixtureResolver() })
    const result = await service.ingest({
      sourceId: greenhouse,
      syncRunId: randomUUID(),
      observedAt: NOW,
      listings: [listing({ organization: `Other ${suffix}`, listingKey: `keep-${suffix}`, sourceUrl: `https://boards.greenhouse.io/it/jobs/keep-${suffix}`, locations: [labelLocation("Berlin, Germany")] })],
      complete: true,
    })
    expect(result.counters.closed).toBeGreaterThanOrEqual(1)
    const rows = await db.execute<{ status: string }>(sql`select status from opportunity where organization = ${`Northwind ${suffix}`}`)
    expect(rows.rows[0].status).toBe("open")
  })

  it("isolates evaluations and feedback by user and enforces append-only feedback", async () => {
    const store = createDrizzleMatchingStore(db)
    const reads = createOpportunityReadRepository(db)
    const page = await reads.candidates({ afterSequence: 0, limit: 50, anyTerms: [], countryCodes: [], includeRemote: true, excludedOrganizationKeys: [] }, NOW)
    const opportunity = page.items.find((item) => item.facts.organization === `Northwind ${suffix}`)
    if (!opportunity) throw new Error("missing opportunity")
    const evaluation = evaluateOpportunity(matchProfile(alice), opportunity, [], NOW)
    await store.upsertEvaluations([
      {
        userId: alice,
        opportunityId: opportunity.opportunityId,
        opportunityVersion: opportunity.version,
        facets: facetsOf(opportunity),
        inputFingerprint: "f".repeat(64),
        evaluation,
        outcome: evaluation.outcome,
        score: evaluation.score,
        runId: null,
        firstMatchedAt: NOW,
        evaluatedAt: NOW,
      },
    ])
    const filter = { outcomes: [], states: [], minimumScore: 0, workplaceModes: [], countryCodes: [], query: null, onlyNew: false, sort: "score" as const, cursor: null, limit: 20 }
    expect((await store.listMatches(alice, filter)).rows).toHaveLength(1)
    expect((await store.listMatches(bob, filter)).rows).toHaveLength(0)
    expect(await store.getEvaluations(bob, [opportunity.opportunityId])).toEqual([])
    const feedback = await store.insertFeedback({
      userId: alice,
      opportunityId: opportunity.opportunityId,
      kind: "saved",
      opportunityVersion: opportunity.version,
      organizationKey: opportunity.facts.organizationKey,
      countryCodes: opportunity.facts.countryCodes,
      evaluationVersion: evaluation.evaluationVersion,
      score: evaluation.score,
      sessionId: null,
    })
    expect(await store.retractFeedback(bob, feedback.id, NOW)).toBeNull()
    await expect(db.execute(sql`update opportunity_feedback set kind = 'dismissed' where id = ${feedback.id}`)).rejects.toThrow()
    expect(await store.retractFeedback(alice, feedback.id, NOW)).not.toBeNull()
    await expect(db.execute(sql`update opportunity_feedback set retracted_at = now() where id = ${feedback.id}`)).rejects.toThrow()
  })

  it("never lets concurrent reservations exceed the weekly ceiling", async () => {
    const budget = createBudgetService({ store: createDrizzleBudgetStore(tx), clock: () => NOW })
    const outcomes = await Promise.all(Array.from({ length: 8 }, (_, index) => budget.reserve(bob, "opportunity_search", `w-${suffix}-${index}`, 4_000)))
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(4)
    expect((await budget.summary(bob)).remainingSeconds).toBe(2_000)
  })
})
