import { describe, expect, it } from "vitest"
import type { GeographicTargetContent } from "@/modules/geography/@types"
import { distanceKm, isInsideBoxes } from "@/modules/geography/server/geodesy"
import { toGeographicFeatureCollection } from "@/modules/geography/server/target-geojson"
import { toGeographicPrefilter } from "@/modules/geography/server/target-prefilter"

const LYON = { latitude: 45.74846, longitude: 4.84671 }

const TARGET: GeographicTargetContent = {
  schemaVersion: 1,
  workArrangements: ["onsite", "remote"],
  includes: [
    {
      id: "lyon-area",
      place: { placeId: "city:2996944", kind: "city", name: "Lyon", countryCode: "FR", regionCode: "84", ...LYON },
      radiusKm: 30,
      priority: "primary",
      arrangements: ["onsite"],
    },
    {
      id: "paris",
      place: { placeId: "city:2988507", kind: "city", name: "Paris", countryCode: "FR", regionCode: "11", latitude: 48.85, longitude: 2.35 },
      radiusKm: null,
      priority: "preferred",
      arrangements: ["onsite"],
    },
    {
      id: "bavaria",
      place: { placeId: "region:DE.02", kind: "region", name: "Bavaria", countryCode: "DE", regionCode: "02", latitude: null, longitude: null },
      radiusKm: null,
      priority: "acceptable",
      arrangements: ["onsite"],
    },
    {
      id: "spain",
      place: { placeId: "country:ES", kind: "country", name: "Spain", countryCode: "ES", regionCode: null, latitude: 40.42, longitude: -3.7 },
      radiusKm: null,
      priority: "acceptable",
      arrangements: ["onsite"],
    },
  ],
  excludes: [
    {
      id: "no-portugal",
      place: { placeId: "country:PT", kind: "country", name: "Portugal", countryCode: "PT", regionCode: null, latitude: 38.7, longitude: -9.1 },
      radiusKm: null,
    },
    {
      id: "no-point",
      place: { placeId: "point:45.7,4.9", kind: "point", name: "Bron", countryCode: "FR", regionCode: "84", latitude: 45.7, longitude: 4.9 },
      radiusKm: 2,
    },
  ],
  remote: { eligibleCountries: ["FR", "BE"] },
  relocation: { stance: "willing", countries: [] },
  workAuthorizations: [],
  unknownSponsorship: "review",
}

describe("toGeographicFeatureCollection", () => {
  const collection = toGeographicFeatureCollection(TARGET)

  it("produces MapLibre-ready GeoJSON with longitude-latitude order", () => {
    expect(collection.type).toBe("FeatureCollection")
    const lyon = collection.features.find((feature) => feature.id === "include:lyon-area:center")
    expect(lyon).toMatchObject({
      type: "Feature",
      geometry: { type: "Point", coordinates: [LYON.longitude, LYON.latitude] },
      properties: { role: "include", shape: "center", kind: "city", radiusKm: 30, priority: "primary", arrangements: ["onsite"] },
    })
  })

  it("adds a closed radius polygon for each area and skips places without coordinates", () => {
    const radius = collection.features.find((feature) => feature.id === "include:lyon-area:radius")
    expect(radius?.geometry.type).toBe("Polygon")
    if (radius?.geometry.type !== "Polygon") return
    const ring = radius.geometry.coordinates[0]
    expect(ring[0]).toEqual(ring.at(-1))
    for (const [longitude, latitude] of ring) expect(distanceKm(LYON, { latitude, longitude })).toBeCloseTo(30, 0)
    expect(collection.features.some((feature) => feature.properties.locationId === "bavaria")).toBe(false)
    expect(collection.features.map((feature) => feature.id)).toEqual([
      "include:lyon-area:center",
      "include:lyon-area:radius",
      "include:paris:center",
      "include:spain:center",
      "exclude:no-portugal:center",
      "exclude:no-point:center",
      "exclude:no-point:radius",
    ])
  })
})

describe("toGeographicPrefilter", () => {
  const prefilter = toGeographicPrefilter(TARGET)

  it("lists countries, regions, exact cities, and bounded areas for candidate prefiltering", () => {
    expect(prefilter).toMatchObject({
      ruleVersion: "geography-fit.1",
      arrangements: ["onsite", "remote"],
      physical: {
        countryCodes: ["ES"],
        regions: [{ countryCode: "DE", regionCode: "02" }],
        cityPlaceIds: ["city:2988507"],
        relocationCountryCodes: "any",
      },
      remoteEligibleCountries: ["BE", "FR"],
      excludedCountryCodes: ["PT"],
    })
    const [area] = prefilter.physical?.areas ?? []
    expect(area).toMatchObject({ locationId: "lyon-area", radiusKm: 30, ...LYON })
    expect(isInsideBoxes({ latitude: 45.76601, longitude: 4.8795 }, area.boxes)).toBe(true)
    expect(isInsideBoxes({ latitude: 48.85, longitude: 2.35 }, area.boxes)).toBe(false)
  })

  it("omits physical filters for remote-only targets and relocation when unwanted", () => {
    expect(toGeographicPrefilter({ ...TARGET, workArrangements: ["remote"], includes: [] }).physical).toBeNull()
    expect(
      toGeographicPrefilter({ ...TARGET, relocation: { stance: "unwilling", countries: [] } }).physical?.relocationCountryCodes,
    ).toBeNull()
    expect(
      toGeographicPrefilter({ ...TARGET, relocation: { stance: "discuss", countries: ["ES", "DE"] } }).physical
        ?.relocationCountryCodes,
    ).toEqual(["DE", "ES"])
  })
})
