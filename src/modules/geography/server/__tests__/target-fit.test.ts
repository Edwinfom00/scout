import { describe, expect, it } from "vitest"
import type { GeographicTargetContent, OpportunityLocation, OpportunityPlace } from "@/modules/geography/@types"
import { evaluateLocationFit } from "@/modules/geography/server/target-fit"

const LYON = { placeId: "city:2996944", countryCode: "FR", regionCode: "84", latitude: 45.74846, longitude: 4.84671 }
const VILLEURBANNE = { placeId: "city:2982652", countryCode: "FR", regionCode: "84", latitude: 45.76601, longitude: 4.8795 }
const GRENOBLE = { placeId: "city:3014728", countryCode: "FR", regionCode: "84", latitude: 45.16667, longitude: 5.71667 }
const PARIS = { placeId: "city:2988507", countryCode: "FR", regionCode: "11", latitude: 48.85341, longitude: 2.3488 }
const BERLIN = { placeId: "city:2950159", countryCode: "DE", regionCode: "16", latitude: 52.52437, longitude: 13.41053 }
const MUNICH = { placeId: "city:2867714", countryCode: "DE", regionCode: "02", latitude: 48.13743, longitude: 11.57549 }
const MADRID = { placeId: "city:3117735", countryCode: "ES", regionCode: "29", latitude: 40.4165, longitude: -3.70256 }
const UNKNOWN_PLACE: OpportunityPlace = { placeId: null, countryCode: null, regionCode: null, latitude: null, longitude: null }

const TARGET: GeographicTargetContent = {
  schemaVersion: 1,
  workArrangements: ["hybrid", "onsite", "remote"],
  includes: [
    {
      id: "lyon-area",
      place: { ...LYON, kind: "city", name: "Lyon" },
      radiusKm: 30,
      priority: "primary",
      arrangements: ["hybrid", "onsite"],
    },
    {
      id: "germany",
      place: { placeId: "country:DE", kind: "country", name: "Germany", countryCode: "DE", regionCode: null, latitude: 52.52, longitude: 13.41 },
      radiusKm: null,
      priority: "acceptable",
      arrangements: ["hybrid"],
    },
  ],
  excludes: [
    {
      id: "no-bavaria",
      place: { placeId: "region:DE.02", kind: "region", name: "Bavaria", countryCode: "DE", regionCode: "02", latitude: 48.14, longitude: 11.58 },
      radiusKm: null,
    },
  ],
  remote: { eligibleCountries: ["DE", "FR"] },
  relocation: { stance: "unwilling", countries: [] },
  workAuthorizations: [
    { countryCode: "DE", status: "requires_sponsorship", evidence: "user_declared" },
    { countryCode: "FR", status: "authorized", evidence: "user_declared" },
  ],
  unknownSponsorship: "review",
}

function opportunity(overrides: Partial<OpportunityLocation>): OpportunityLocation {
  return { workplaceMode: "onsite", physicalPlaces: [], remoteEligibleCountries: [], sponsorship: "unknown", ...overrides }
}

function fit(overrides: Partial<OpportunityLocation>, target: GeographicTargetContent = TARGET) {
  return evaluateLocationFit(target, opportunity(overrides))
}

describe("evaluateLocationFit: physical work", () => {
  it("matches a place inside a radius with distance, priority, and authorization", () => {
    expect(fit({ physicalPlaces: [VILLEURBANNE] })).toEqual({
      ruleVersion: "geography-fit.1",
      outcome: "eligible",
      reasons: ["matched_location", "work_authorized"],
      reviewConditions: [],
      concerns: [],
      exclusions: [],
      matchedLocationIds: ["lyon-area"],
      priority: "primary",
      distanceKm: 3.2,
    })
  })

  it("excludes a place outside every target area when relocation is not wanted", () => {
    expect(fit({ physicalPlaces: [GRENOBLE] })).toMatchObject({ outcome: "excluded", exclusions: ["outside_target_area"] })
  })

  it("excludes a work arrangement the user does not accept", () => {
    const onsiteOnly = { ...TARGET, workArrangements: ["onsite" as const] }
    expect(fit({ workplaceMode: "hybrid", physicalPlaces: [LYON] }, onsiteOnly)).toMatchObject({
      outcome: "excluded",
      exclusions: ["arrangement_not_accepted"],
    })
  })

  it("matches only locations that allow the opportunity's arrangement", () => {
    expect(fit({ workplaceMode: "onsite", physicalPlaces: [BERLIN] })).toMatchObject({
      outcome: "excluded",
      exclusions: ["outside_target_area"],
    })
    expect(fit({ workplaceMode: "hybrid", physicalPlaces: [BERLIN], sponsorship: "offered" })).toMatchObject({
      outcome: "eligible",
      reasons: ["matched_location", "sponsorship_offered"],
      matchedLocationIds: ["germany"],
      priority: "acceptable",
      distanceKm: null,
    })
  })

  it("applies exclusions before inclusions", () => {
    expect(fit({ workplaceMode: "hybrid", physicalPlaces: [MUNICH], sponsorship: "offered" })).toMatchObject({
      outcome: "excluded",
      exclusions: ["excluded_location"],
    })
    expect(fit({ workplaceMode: "hybrid", physicalPlaces: [MUNICH, LYON] })).toMatchObject({
      outcome: "eligible",
      matchedLocationIds: ["lyon-area"],
    })
  })

  it("matches a city without radius only by identifier and a region by code", () => {
    const target: GeographicTargetContent = {
      ...TARGET,
      includes: [
        { ...TARGET.includes[0], id: "lyon-only", radiusKm: null },
        {
          id: "ile-de-france",
          place: { placeId: "region:FR.11", kind: "region", name: "Île-de-France", countryCode: "FR", regionCode: "11", latitude: null, longitude: null },
          radiusKm: null,
          priority: "preferred",
          arrangements: ["onsite"],
        },
      ],
    }
    expect(fit({ physicalPlaces: [VILLEURBANNE] }, target).outcome).toBe("excluded")
    expect(fit({ physicalPlaces: [LYON] }, target).matchedLocationIds).toEqual(["lyon-only"])
    expect(fit({ physicalPlaces: [PARIS] }, target)).toMatchObject({ outcome: "eligible", priority: "preferred" })
  })

  it("keeps the best priority and nearest distance across matches", () => {
    const target: GeographicTargetContent = {
      ...TARGET,
      includes: [
        { ...TARGET.includes[0], id: "wide", radiusKm: 200, priority: "acceptable" },
        { ...TARGET.includes[0], id: "near", radiusKm: 10, priority: "preferred" },
      ],
    }
    expect(fit({ physicalPlaces: [VILLEURBANNE, GRENOBLE] }, target)).toMatchObject({
      matchedLocationIds: ["wide", "near"],
      priority: "preferred",
      distanceKm: 3.2,
    })
  })

  it("returns review for unknown places, never a guess", () => {
    expect(fit({ physicalPlaces: [] })).toMatchObject({ outcome: "review", reviewConditions: ["location_unknown"] })
    expect(fit({ physicalPlaces: [UNKNOWN_PLACE] })).toMatchObject({ outcome: "review", reviewConditions: ["location_unknown"] })
    expect(fit({ physicalPlaces: [UNKNOWN_PLACE, LYON] }).outcome).toBe("eligible")
  })

  it("treats an unspecified workplace mode as a concern or a review condition", () => {
    expect(fit({ workplaceMode: "unspecified", physicalPlaces: [LYON] })).toMatchObject({
      outcome: "eligible",
      concerns: ["workplace_mode_unknown"],
    })
    const onsiteOnly = { ...TARGET, workArrangements: ["onsite" as const] }
    expect(fit({ workplaceMode: "unspecified", physicalPlaces: [LYON] }, onsiteOnly)).toMatchObject({
      outcome: "review",
      reviewConditions: ["workplace_mode_unknown"],
    })
    const remoteOnly = { ...TARGET, workArrangements: ["remote" as const] }
    expect(fit({ workplaceMode: "unspecified", physicalPlaces: [LYON] }, remoteOnly).outcome).toBe("review")
  })
})

describe("evaluateLocationFit: relocation", () => {
  it("accepts a place outside the target when the user is willing to relocate there", () => {
    const willing = { ...TARGET, relocation: { stance: "willing" as const, countries: ["ES"] } }
    expect(fit({ physicalPlaces: [MADRID] }, willing)).toMatchObject({
      outcome: "eligible",
      reasons: ["relocation_willing"],
      concerns: ["work_authorization_unknown"],
    })
    expect(fit({ physicalPlaces: [PARIS] }, willing).exclusions).toEqual(["outside_target_area"])
  })

  it("asks for review when relocation is open to discussion and any country is allowed", () => {
    const discuss = { ...TARGET, relocation: { stance: "discuss" as const, countries: [] } }
    expect(fit({ physicalPlaces: [PARIS] }, discuss)).toMatchObject({
      outcome: "review",
      reviewConditions: ["relocation_to_discuss"],
      reasons: ["work_authorized"],
    })
  })
})

describe("evaluateLocationFit: remote work", () => {
  it("requires an explicit shared remote country", () => {
    expect(fit({ workplaceMode: "remote", remoteEligibleCountries: ["FR", "BE"] })).toMatchObject({
      outcome: "eligible",
      reasons: ["remote_country_eligible", "work_authorized"],
    })
    expect(fit({ workplaceMode: "remote", remoteEligibleCountries: ["US"] })).toMatchObject({
      outcome: "excluded",
      exclusions: ["remote_country_ineligible"],
    })
  })

  it("never treats remote without countries as worldwide", () => {
    expect(fit({ workplaceMode: "remote" })).toMatchObject({
      outcome: "review",
      reviewConditions: ["remote_eligibility_unknown"],
    })
  })

  it("excludes remote work when the user does not accept it", () => {
    const onsite = { ...TARGET, workArrangements: ["onsite" as const], remote: null }
    expect(fit({ workplaceMode: "remote", remoteEligibleCountries: ["FR"] }, onsite).exclusions).toEqual([
      "arrangement_not_accepted",
    ])
  })
})

describe("evaluateLocationFit: work authorization and sponsorship", () => {
  const germanyRemote = { workplaceMode: "remote" as const, remoteEligibleCountries: ["DE"] }

  it("accepts offered sponsorship and excludes refused sponsorship", () => {
    expect(fit({ ...germanyRemote, sponsorship: "offered" }).reasons).toContain("sponsorship_offered")
    expect(fit({ ...germanyRemote, sponsorship: "not_offered" })).toMatchObject({
      outcome: "excluded",
      exclusions: ["sponsorship_not_offered"],
    })
  })

  it("follows the user's handling of unknown sponsorship", () => {
    expect(fit(germanyRemote)).toMatchObject({ outcome: "review", reviewConditions: ["sponsorship_unknown"] })
    expect(fit(germanyRemote, { ...TARGET, unknownSponsorship: "exclude" })).toMatchObject({
      outcome: "excluded",
      exclusions: ["sponsorship_unknown"],
    })
  })

  it("uses the most favorable eligible country", () => {
    expect(fit({ workplaceMode: "remote", remoteEligibleCountries: ["DE", "FR"], sponsorship: "not_offered" })).toMatchObject({
      outcome: "eligible",
      reasons: ["remote_country_eligible", "work_authorized"],
    })
  })

  it("surfaces undeclared authorization as a concern without inferring it", () => {
    const undeclared = { ...TARGET, workAuthorizations: [] }
    expect(fit({ physicalPlaces: [LYON] }, undeclared)).toMatchObject({
      outcome: "eligible",
      concerns: ["work_authorization_unknown"],
    })
  })

  it("is deterministic for the same inputs", () => {
    const input = { physicalPlaces: [VILLEURBANNE, BERLIN], workplaceMode: "hybrid" as const }
    expect(fit(input)).toEqual(fit(input))
  })
})
