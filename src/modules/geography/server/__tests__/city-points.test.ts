import { describe, expect, it } from "vitest"
import { CITY_POINT_TIERS } from "@/modules/geography/constants/places"
import { getCityPoints, respondWithCityPoints } from "@/modules/geography/server/city-points"
import { getPlaceDirectory } from "@/modules/geography/server/place-data"

describe("city points", () => {
  it("lists cities of at least 100,000 people, largest first, with directory identifiers and tiers", async () => {
    const { features } = getCityPoints()
    expect(features.length).toBeGreaterThan(4000)
    expect(features.every((feature) => feature.properties.population >= 100_000)).toBe(true)
    const populations = features.map((feature) => feature.properties.population)
    expect(populations).toEqual([...populations].sort((a, b) => b - a))
    const lyon = features.find((feature) => feature.properties.placeId === "city:2996944")
    expect(lyon?.properties).toMatchObject({ name: "Lyon", countryCode: "FR" })
    expect(await getPlaceDirectory().resolve("city:2996944")).toMatchObject({ kind: "city", countryCode: "FR" })
    for (const { properties } of features) {
      const expected = CITY_POINT_TIERS.find((tier) => properties.population >= tier.minPopulation)?.tier
      expect(properties.tier).toBe(expected)
    }
  }, 20_000)

  it("serves GeoJSON with public caching", async () => {
    const response = respondWithCityPoints()
    expect(response.headers.get("Cache-Control")).toMatch(/^public, max-age=\d+/)
    expect((await response.json()).type).toBe("FeatureCollection")
  }, 20_000)
})
