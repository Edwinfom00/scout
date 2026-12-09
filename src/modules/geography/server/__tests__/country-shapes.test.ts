import { describe, expect, it } from "vitest"
import countryShapes from "@/modules/geography/data/country-shapes.json"
import placeReference from "@/modules/geography/data/place-reference.json"
import { respondWithCountryShapes } from "@/modules/geography/server/country-shapes"

describe("bundled country shapes", () => {
  it("carries its source and license and uses directory country codes", () => {
    expect(countryShapes).toMatchObject({ license: "Public domain", retrievedOn: "2026-12-09", type: "FeatureCollection" })
    const known = new Set(placeReference.countries.map(([code]) => code))
    const codes = countryShapes.features.map((feature) => feature.properties.code).filter((code) => code !== "")
    expect(new Set(codes).size).toBe(codes.length)
    expect(codes.length).toBeGreaterThan(230)
    expect(codes.filter((code) => !known.has(code))).toEqual([])
    expect(countryShapes.features.every((feature) => feature.geometry.type === "MultiPolygon")).toBe(true)
  })

  it("places each label inside its country's extent with a display rank", () => {
    for (const { properties } of countryShapes.features) {
      expect([1, 2, 3]).toContain(properties.labelRank)
      expect(Math.abs(properties.labelLatitude)).toBeLessThanOrEqual(90)
      expect(Math.abs(properties.labelLongitude)).toBeLessThanOrEqual(180)
    }
    const france = countryShapes.features.find((feature) => feature.properties.code === "FR")?.properties
    expect(france?.labelLatitude).toBeGreaterThan(42)
    expect(france?.labelLatitude).toBeLessThan(51)
    expect(france?.labelLongitude).toBeGreaterThan(-5)
    expect(france?.labelLongitude).toBeLessThan(8)
  })

  it("serves GeoJSON with public caching and no source metadata", async () => {
    const response = respondWithCountryShapes()
    expect(response.headers.get("Cache-Control")).toMatch(/^public, max-age=\d+/)
    const body = await response.json()
    expect(body.type).toBe("FeatureCollection")
    expect(body.features).toHaveLength(countryShapes.features.length)
    expect(body).not.toHaveProperty("license")
  })
})
