import { describe, expect, it } from "vitest"
import type { NormalizedListing } from "@/modules/opportunity-index/@types"
import { decideCanonical } from "@/modules/opportunity-index/server/canonicalize"
import { deriveFreshness } from "@/modules/opportunity-index/server/freshness"
import { createIngestService } from "@/modules/opportunity-index/server/ingest-service"
import { normalizeListing } from "@/modules/opportunity-index/server/normalize-listing"
import { NOW, createFixtureResolver, labelLocation, listing } from "@/modules/opportunity-index/server/__tests__/fixtures"
import { createMemoryIndexStore } from "@/modules/opportunity-index/server/__tests__/memory-index-store"

const resolver = createFixtureResolver()

async function normalized(overrides: Parameters<typeof listing>[0] = {}): Promise<NormalizedListing> {
  const result = await normalizeListing(listing(overrides), resolver, NOW)
  if (!result.ok) throw new Error(result.rejection.reason)
  return result.listing
}

function setup() {
  const store = createMemoryIndexStore()
  const service = createIngestService({ store, resolver })
  return { store, service }
}

describe("normalizeListing", () => {
  it("produces a canonical listing with field provenance and unknowns preserved", async () => {
    const result = await normalized()
    expect(result).toMatchObject({
      title: "Senior Product Designer",
      organization: "Northwind GmbH",
      organizationKey: "northwind",
      organizationWebsite: "https://northwind.example",
      canonicalUrl: "https://boards.greenhouse.io/northwind/jobs/4001",
      employmentType: "full_time",
      seniority: "senior",
      minimumYearsExperience: 5,
      workplaceMode: "hybrid",
      countryCodes: ["FR"],
      salary: { minimum: 65000, maximum: 80000, currency: "EUR", period: "year" },
      languages: ["English", "French"],
      sponsorship: "not_offered",
      department: "Design",
    })
    expect(result.places[0]).toMatchObject({ placeId: "city:2988507", countryCode: "FR", resolution: "exact" })
    expect(result.requiredSkills).toEqual(expect.arrayContaining(["Figma", "Prototyping", "Design systems"]))
    expect(result.preferredSkills).toEqual(expect.arrayContaining(["React"]))
    expect(result.responsibilities).toHaveLength(3)
    expect(result.fieldEvidence).toMatchObject({ salary: "source_text", workplaceMode: "source_structured", seniority: "source_text" })
    expect(result.contentHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it("keeps the workplace mode unspecified when nothing states it", async () => {
    const result = await normalized({ workplaceText: null, descriptionHtml: "<p>Join us.</p>", title: "Product Designer" })
    expect(result.workplaceMode).toBe("unspecified")
    expect(result.fieldEvidence.workplaceMode).toBe("absent")
  })

  it("treats remote-only locations as remote and records eligible countries", async () => {
    const result = await normalized({ workplaceText: null, locations: [labelLocation("Remote - Germany"), labelLocation("Remote - Spain")] })
    expect(result.workplaceMode).toBe("remote")
    expect(result.places).toEqual([])
    expect(result.remoteEligibleCountries).toEqual(["DE", "ES"])
  })

  it("strips arrangement words from place labels", async () => {
    const result = await normalized({ locations: [labelLocation("Hybrid - London")] })
    expect(result.places[0]).toMatchObject({ label: "Hybrid - London", placeId: "city:2643743", resolution: "inferred" })
  })

  it("treats countries of an explicitly remote role as remote eligibility, but never cities", async () => {
    const byCountry = await normalized({ workplaceText: "Remote", locations: [labelLocation("Spain")] })
    expect(byCountry.remoteEligibleCountries).toEqual(["ES"])
    const byCity = await normalized({ workplaceText: "Remote", locations: [labelLocation("Madrid, Spain")] })
    expect(byCity.remoteEligibleCountries).toEqual([])
    const notRemote = await normalized({ workplaceText: "Hybrid", locations: [labelLocation("Spain")] })
    expect(notRemote.remoteEligibleCountries).toEqual([])
  })

  it("leaves an ambiguous city without country unresolved rather than guessing", async () => {
    const result = await normalized({ locations: [labelLocation("Springfield")] })
    expect(result.places[0]).toMatchObject({ placeId: null, resolution: "unresolved" })
  })

  it("is deterministic: the same input yields the same hash", async () => {
    expect((await normalized()).contentHash).toBe((await normalized()).contentHash)
  })

  it("rejects listings without a title, an organization, or a valid URL", async () => {
    expect(await normalizeListing(listing({ title: "  " }), resolver, NOW)).toMatchObject({ ok: false, rejection: { reason: "missing_title" } })
    expect(await normalizeListing(listing({ organization: "" }), resolver, NOW)).toMatchObject({ ok: false, rejection: { reason: "missing_organization" } })
    expect(await normalizeListing(listing({ sourceUrl: "ftp://x" }), resolver, NOW)).toMatchObject({ ok: false, rejection: { reason: "invalid_url" } })
  })

  it("drops a publication date in the future", async () => {
    expect((await normalized({ publishedAt: "2027-06-01T00:00:00Z" })).publishedAt).toBeNull()
  })
})

describe("decideCanonical", () => {
  it("never merges two listings of the same source by identity", async () => {
    const first = await normalized()
    const second = await normalized({ listingKey: "4002", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/4002" })
    expect(second.identityKey).toBe(first.identityKey)
    const decision = decideCanonical({
      sourceId: "ats:greenhouse:northwind",
      listing: second,
      existingOpportunityId: null,
      candidates: [
        {
          opportunityId: "o1",
          sequence: 1,
          canonicalUrl: first.canonicalUrl,
          applicationUrl: first.applicationUrl,
          organizationKey: first.organizationKey,
          titleKey: first.titleKey,
          countryCodes: first.countryCodes,
          identityKey: first.identityKey,
          descriptionFingerprint: first.descriptionFingerprint,
          sourceIds: ["ats:greenhouse:northwind"],
        },
      ],
    })
    expect(decision).toEqual({ kind: "create", rule: "new_opportunity" })
  })

  it("keeps ambiguous identity matches distinct", async () => {
    const value = await normalized()
    const candidate = {
      canonicalUrl: "https://other.example/a",
      applicationUrl: "https://other.example/a",
      organizationKey: value.organizationKey,
      titleKey: value.titleKey,
      countryCodes: value.countryCodes,
      identityKey: value.identityKey,
      descriptionFingerprint: null,
      sourceIds: ["ats:lever:northwind"],
    }
    const decision = decideCanonical({
      sourceId: "ats:greenhouse:northwind",
      listing: value,
      existingOpportunityId: null,
      candidates: [
        { ...candidate, opportunityId: "o1", sequence: 1 },
        { ...candidate, opportunityId: "o2", sequence: 2, canonicalUrl: "https://other.example/b", applicationUrl: "https://other.example/b" },
      ],
    })
    expect(decision.kind).toBe("create")
  })
})

describe("ingest service", () => {
  const greenhouse = "ats:greenhouse:northwind"
  const lever = "ats:lever:northwind"

  it("creates canonical opportunities and reuses unchanged observations", async () => {
    const { store, service } = setup()
    const first = await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    expect(first.counters).toMatchObject({ received: 1, created: 1, unchanged: 0 })
    const later = new Date(NOW.getTime() + 3_600_000)
    const second = await service.ingest({ sourceId: greenhouse, syncRunId: "r2", observedAt: later, listings: [listing()], complete: true })
    expect(second.counters).toMatchObject({ created: 0, changed: 0, unchanged: 1 })
    expect([...store.opportunities.values()][0]).toMatchObject({ version: 1, lastObservedAt: later })
  })

  it("links the same opening seen on another source while keeping both sightings", async () => {
    const { store, service } = setup()
    await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    const duplicate = listing({
      listingKey: "b1c2d3e4-0000-4000-8000-000000000001",
      sourceUrl: "https://jobs.lever.co/northwind/b1c2d3e4-0000-4000-8000-000000000001",
      title: "Senior Product Designer",
      organization: "Northwind",
    })
    const result = await service.ingest({ sourceId: lever, syncRunId: "r2", observedAt: NOW, listings: [duplicate], complete: true })
    expect(result.counters).toMatchObject({ created: 0, linked: 1 })
    expect(store.opportunities.size).toBe(1)
    expect(store.records.map((record) => record.linkRule)).toEqual(["new_opportunity", "cross_source_identity"])
  })

  it("keeps distinct openings from the same company and title as separate opportunities", async () => {
    const { store, service } = setup()
    await service.ingest({
      sourceId: greenhouse,
      syncRunId: "r1",
      observedAt: NOW,
      listings: [listing(), listing({ listingKey: "4002", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/4002" })],
      complete: true,
    })
    expect(store.opportunities.size).toBe(2)
  })

  it("does not merge the same title in different cities", async () => {
    const { store, service } = setup()
    await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    await service.ingest({
      sourceId: lever,
      syncRunId: "r2",
      observedAt: NOW,
      listings: [listing({ listingKey: "lv-2", sourceUrl: "https://jobs.lever.co/northwind/lv-2", locations: [labelLocation("Berlin, Germany")], descriptionHtml: "<p>A different opening in Berlin with its own description.</p>" })],
      complete: true,
    })
    expect(store.opportunities.size).toBe(2)
  })

  it("versions changed facts and closes listings missing from a complete response", async () => {
    const { store, service } = setup()
    await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    const changed = await service.ingest({
      sourceId: greenhouse,
      syncRunId: "r2",
      observedAt: NOW,
      listings: [listing({ title: "Lead Product Designer" })],
      complete: true,
    })
    expect(changed.counters.changed).toBe(1)
    expect([...store.opportunities.values()][0].version).toBe(2)
    const closed = await service.ingest({
      sourceId: greenhouse,
      syncRunId: "r3",
      observedAt: NOW,
      listings: [listing({ listingKey: "4010", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/4010", title: "Accountant" })],
      complete: true,
    })
    expect(closed.counters.closed).toBe(1)
    expect([...store.opportunities.values()][0].status).toBe("closed")
  })

  it("skips closure when a source suddenly returns nothing or the response is partial", async () => {
    const { store, service } = setup()
    await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    const empty = await service.ingest({ sourceId: greenhouse, syncRunId: "r2", observedAt: NOW, listings: [], complete: true })
    expect(empty.closureSkipped).toBe(true)
    const partial = await service.ingest({ sourceId: greenhouse, syncRunId: "r3", observedAt: NOW, listings: [], complete: false })
    expect(partial.closureSkipped).toBe(true)
    expect(store.records[0].status).toBe("open")
  })

  it("reopens a closed listing that reappears", async () => {
    const { store, service } = setup()
    await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    await service.ingest({ sourceId: greenhouse, syncRunId: "r2", observedAt: NOW, listings: [listing({ listingKey: "9", sourceUrl: "https://boards.greenhouse.io/northwind/jobs/9" })], complete: true })
    const back = await service.ingest({ sourceId: greenhouse, syncRunId: "r3", observedAt: NOW, listings: [listing()], complete: true })
    expect(back.counters.reopened).toBe(1)
    expect(store.opportunities.get("opportunity-1")?.status).toBe("open")
  })

  it("counts rejected listings and does not close them", async () => {
    const { store, service } = setup()
    await service.ingest({ sourceId: greenhouse, syncRunId: "r1", observedAt: NOW, listings: [listing()], complete: true })
    const result = await service.ingest({ sourceId: greenhouse, syncRunId: "r2", observedAt: NOW, listings: [listing({ title: "" })], complete: true })
    expect(result.counters.rejected).toBe(1)
    expect(store.records[0].status).toBe("open")
  })
})

describe("freshness", () => {
  it.each([
    [1, "current"],
    [48, "aging"],
    [24 * 10, "stale"],
  ] as const)("derives %s hours old as %s", (hours, expected) => {
    expect(deriveFreshness({ status: "open", lastObservedAt: new Date(NOW.getTime() - hours * 3_600_000), expiresAt: null, now: NOW })).toBe(expected)
  })

  it("treats closed and expired postings as expired", () => {
    expect(deriveFreshness({ status: "closed", lastObservedAt: NOW, expiresAt: null, now: NOW })).toBe("expired")
    expect(deriveFreshness({ status: "open", lastObservedAt: NOW, expiresAt: new Date(NOW.getTime() - 1), now: NOW })).toBe("expired")
  })
})
