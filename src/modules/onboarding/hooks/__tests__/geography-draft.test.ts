import { describe, expect, it } from "vitest"
import { geographicTargetInputSchema } from "@/modules/geography/validators/geographic-target"
import {
  addLocation,
  countryRoleOf,
  draftFromTarget,
  emptyGeographyDraft,
  locationIssuesOf,
  pointPlaceId,
  removeLocation,
  sectionIssueOf,
  toGeographyInput,
  wrapLongitude,
  type DraftPlace,
} from "@/modules/onboarding/hooks/geography-draft"

const IDS = [
  "6f9c1f8e-3b7a-4c2e-9a51-0d4b8f3e2a10",
  "0c2d7e4a-8f1b-4d6c-a3e9-5b7f1c2d8e40",
  "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c50",
]

const LYON: DraftPlace = {
  placeId: "city:2996944",
  kind: "city",
  name: "Lyon",
  countryCode: "FR",
  latitude: 45.7485,
  longitude: 4.8467,
}

const FRANCE: DraftPlace = {
  placeId: "country:FR",
  kind: "country",
  name: "France",
  countryCode: "FR",
  latitude: null,
  longitude: null,
}

function pin(latitude: number, longitude: number): DraftPlace {
  return { placeId: pointPlaceId(latitude, longitude), kind: "point", name: "", countryCode: null, latitude, longitude }
}

describe("geography draft", () => {
  it("produces input the server schema accepts", () => {
    let values = addLocation(emptyGeographyDraft(), "include", LYON, IDS[0])
    values = addLocation(values, "include", pin(52.52, 13.405), IDS[1])
    values = addLocation(values, "exclude", FRANCE, IDS[2])
    const parsed = geographicTargetInputSchema.safeParse(toGeographyInput(values))
    expect(parsed.success).toBe(true)
    expect(values.includes[0].priority).toBe("primary")
    expect(values.includes[1]).toMatchObject({ priority: "preferred", radiusKm: 25 })
  })

  it("sends only place identifiers, never names or coordinates", () => {
    const values = addLocation(emptyGeographyDraft(), "include", LYON, IDS[0])
    expect(toGeographyInput(values).includes[0].place).toEqual({ placeId: "city:2996944" })
  })

  it("moves a place between destinations and exclusions instead of duplicating it", () => {
    let values = addLocation(emptyGeographyDraft(), "include", FRANCE, IDS[0])
    values = addLocation(values, "exclude", FRANCE, IDS[1])
    expect(values.includes).toHaveLength(0)
    expect(values.excludes).toHaveLength(1)
    expect(countryRoleOf(values, "FR")).toBe("exclude")
    expect(addLocation(values, "exclude", FRANCE, IDS[2])).toBe(values)
    expect(removeLocation(values, "exclude", IDS[1]).excludes).toHaveLength(0)
  })

  it("sends remote countries only when remote is accepted and relocation countries only when allowed", () => {
    const values = {
      ...emptyGeographyDraft(),
      workArrangements: ["remote" as const],
      remoteCountries: ["DE"],
      relocation: { stance: "unwilling" as const, countries: ["CA"] },
    }
    const withPlace = addLocation(values, "include", LYON, IDS[0])
    const input = toGeographyInput(withPlace)
    expect(input.remote).toEqual({ eligibleCountries: ["DE"] })
    expect(input.relocation.countries).toEqual([])
    expect(input.includes).toEqual([])
    expect(toGeographyInput({ ...values, workArrangements: ["onsite"] }).remote).toBeNull()
  })

  it("keeps per-place arrangements within the accepted ones", () => {
    let values = addLocation(emptyGeographyDraft(), "include", LYON, IDS[0])
    values = { ...values, workArrangements: ["hybrid"] }
    expect(toGeographyInput(values).includes[0].arrangements).toEqual(["hybrid"])
  })

  it("drops radii on countries and keeps them on areas", () => {
    let values = addLocation(emptyGeographyDraft(), "include", FRANCE, IDS[0])
    values = { ...values, includes: values.includes.map((location) => ({ ...location, radiusKm: 40 })) }
    expect(toGeographyInput(values).includes[0].radiusKm).toBeNull()
  })

  it("round-trips a saved target", () => {
    const values = draftFromTarget({
      schemaVersion: 1,
      workArrangements: ["onsite", "remote"],
      includes: [
        {
          id: IDS[0],
          place: { placeId: "city:2996944", kind: "city", name: "Lyon", countryCode: "FR", regionCode: "84", latitude: 45.7485, longitude: 4.8467 },
          radiusKm: 30,
          priority: "primary",
          arrangements: ["onsite"],
        },
      ],
      excludes: [],
      remote: { eligibleCountries: ["FR"] },
      relocation: { stance: "discuss", countries: ["CA"] },
      workAuthorizations: [{ countryCode: "FR", status: "authorized", evidence: "user_declared" }],
      unknownSponsorship: "exclude",
    })
    const input = toGeographyInput(values)
    expect(input.includes[0]).toMatchObject({ id: IDS[0], radiusKm: 30, priority: "primary" })
    expect(input.workAuthorizations).toEqual([{ countryCode: "FR", status: "authorized" }])
    expect(geographicTargetInputSchema.safeParse(input).success).toBe(true)
  })

  it("rounds pins and wraps longitudes", () => {
    expect(pointPlaceId(48.856613, 2.352222)).toBe("point:48.8566,2.3522")
    expect(wrapLongitude(190)).toBe(-170)
    expect(wrapLongitude(-181)).toBe(179)
  })

  it("maps server issue paths to fields and sections", () => {
    const issues = {
      "includes.1.radiusKm": "radius_out_of_range",
      "remote.eligibleCountries": "remote_countries_required",
    } as const
    expect(locationIssuesOf(issues, "include", 1)).toEqual({ radiusKm: "radius_out_of_range" })
    expect(locationIssuesOf(issues, "include", 0)).toEqual({})
    expect(sectionIssueOf(issues, "remote")).toBe("remote_countries_required")
    expect(sectionIssueOf(issues, "relocation")).toBeNull()
  })
})
