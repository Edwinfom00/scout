import type { GeographicTargetVersionRecord } from "@/modules/geography/@types"
import type { MatchInputs } from "@/modules/matching/server/search-service"
import { buildMatchProfile } from "@/modules/matching/server/match-inputs"
import type { ExtractedListing, PublishedOpportunity } from "@/modules/opportunity-index/@types"
import { normalizeListing } from "@/modules/opportunity-index/server/normalize-listing"
import { NOW, createFixtureResolver, listing } from "@/modules/opportunity-index/server/__tests__/fixtures"
import type { ProfileVersionRecord } from "@/modules/professional-profile/@types"
import type { CareerObjectivesVersionRecord } from "@/modules/targeting/@types"

export { NOW }

const HASH = (seed: string) => seed.repeat(64).slice(0, 64)

export function profileRecord(userId = "00000000-0000-4000-8000-000000000001"): ProfileVersionRecord {
  return {
    id: `profile-${userId}`,
    sequence: 1,
    userId,
    version: 1,
    verification: "user_confirmed",
    contentHash: HASH("a"),
    sessionId: null,
    createdAt: NOW,
    facts: {
      headline: "Product designer for B2B payments",
      summary: null,
      experiences: [
        { id: "e1", title: "Product Designer", organization: "Fictive Pay", location: "Paris", employmentType: "full_time", startMonth: "2018-01", endMonth: "2021-12", current: false, summary: null, origin: "user" },
        { id: "e2", title: "Senior Product Designer", organization: "Imaginary Bank", location: "Paris", employmentType: "full_time", startMonth: "2022-01", endMonth: null, current: true, summary: null, origin: "user" },
      ],
      education: [],
      skills: ["Figma", "Prototyping", "User research", "Design systems"].map((name) => ({ name, origin: "user" as const })),
      projects: [{ id: "p1", name: "Checkout", role: null, url: null, startMonth: null, endMonth: null, summary: null, skills: ["React"], origin: "user" }],
      languages: [
        { name: "English", level: "fluent", origin: "user" },
        { name: "French", level: "native", origin: "user" },
      ],
      certifications: [],
      links: [],
    },
  } as unknown as ProfileVersionRecord
}

export function objectivesRecord(userId = "00000000-0000-4000-8000-000000000001", overrides: Partial<CareerObjectivesVersionRecord["objectives"]> = {}): CareerObjectivesVersionRecord {
  return {
    id: `objectives-${userId}`,
    sequence: 1,
    userId,
    version: 1,
    schemaVersion: 1,
    contentHash: HASH("b"),
    sessionId: null,
    createdAt: NOW,
    objectives: {
      schemaVersion: 1,
      roles: [{ id: "designer", title: "Product Designer", alternativeTitles: ["UX Designer"], seniority: ["mid", "senior"], priority: "primary" }],
      employmentTypes: ["full_time"],
      industries: [],
      skills: [],
      compensation: { currency: "EUR", period: "year", minimum: 60000, target: 75000, unpublished: "review" },
      exclusions: { keywords: [], organizations: ["Acme Corp"], industries: [] },
      ...overrides,
    },
  }
}

export function geographyRecord(userId = "00000000-0000-4000-8000-000000000001"): GeographicTargetVersionRecord {
  return {
    id: `geography-${userId}`,
    sequence: 1,
    userId,
    version: 1,
    schemaVersion: 1,
    placeDataVersion: "fixture",
    contentHash: HASH("c"),
    sessionId: null,
    createdAt: NOW,
    target: {
      schemaVersion: 1,
      workArrangements: ["hybrid", "onsite", "remote"],
      includes: [
        {
          id: "paris",
          place: { placeId: "city:2988507", kind: "city", name: "Paris", countryCode: "FR", regionCode: "11", latitude: 48.8534, longitude: 2.3488 },
          radiusKm: 30,
          priority: "primary",
          arrangements: ["hybrid", "onsite"],
        },
      ],
      excludes: [],
      remote: { eligibleCountries: ["FR", "DE"] },
      relocation: { stance: "unwilling", countries: [] },
      workAuthorizations: [
        { countryCode: "FR", status: "authorized", evidence: "user_declared" },
        { countryCode: "DE", status: "requires_sponsorship", evidence: "user_declared" },
      ],
      unknownSponsorship: "review",
    },
  }
}

export function matchInputs(userId?: string): MatchInputs {
  return { profile: profileRecord(userId), objectives: objectivesRecord(userId), geography: geographyRecord(userId) }
}

export function matchProfile(userId?: string) {
  const inputs = matchInputs(userId)
  return buildMatchProfile(inputs.profile, inputs.objectives, inputs.geography, NOW)
}

let sequence = 0

export async function published(
  overrides: Partial<ExtractedListing> = {},
  meta: Partial<Pick<PublishedOpportunity, "opportunityId" | "version" | "freshness" | "sequence">> = {},
): Promise<PublishedOpportunity> {
  const result = await normalizeListing(listing(overrides), createFixtureResolver(), NOW)
  if (!result.ok) throw new Error(result.rejection.reason)
  const { listingKey, sourceUrl, contentHash, identityKey, normalizationVersion, ...facts } = result.listing
  void listingKey
  void contentHash
  void identityKey
  void normalizationVersion
  sequence += 1
  const id = meta.opportunityId ?? `00000000-0000-4000-9000-${String(sequence).padStart(12, "0")}`
  return {
    opportunityId: id,
    sequence: meta.sequence ?? sequence,
    version: meta.version ?? 1,
    status: "open",
    freshness: meta.freshness ?? "current",
    verification: "verified",
    facts,
    sources: [
      {
        sourceId: "ats:greenhouse:northwind",
        provenance: { channel: "public_ats", provider: "greenhouse", boardToken: "northwind", private: false },
        listingKey: result.listing.listingKey,
        sourceUrl,
        applicationUrl: facts.applicationUrl,
        status: "open",
        linkRule: "new_opportunity",
        firstSeenAt: NOW,
        lastObservedAt: NOW,
      },
    ],
    firstSeenAt: NOW,
    lastObservedAt: NOW,
    closedAt: null,
  }
}
