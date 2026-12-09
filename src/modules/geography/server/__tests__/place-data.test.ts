import { describe, expect, it } from "vitest"
import { PLACE_DATA_VERSION } from "@/modules/geography/constants/target"
import placeReference from "@/modules/geography/data/place-reference.json"
import { getPlaceDirectory } from "@/modules/geography/server/place-data"

describe("bundled place data", () => {
  it("carries its source, license, and current ISO country list", () => {
    expect(placeReference).toMatchObject({ license: "CC BY 4.0", retrievedOn: "2026-12-09" })
    const codes = placeReference.countries.map(([code]) => code)
    expect(codes).toHaveLength(250)
    expect(codes).toEqual([...codes].sort())
    expect(codes).not.toContain("AN")
    expect(placeReference.regions.length).toBeGreaterThan(3800)
    expect(placeReference.regions.every(([country]) => codes.includes(country))).toBe(true)
  })

  it("resolves real places through the cached local directory", async () => {
    const directory = getPlaceDirectory()
    expect(directory.version).toBe(PLACE_DATA_VERSION)
    const [lyon] = await directory.search({ query: "lyon", kinds: ["city"], countryCode: "FR", locale: "fr" })
    expect(lyon).toMatchObject({
      placeId: "city:2996944",
      countryCode: "FR",
      regionCode: "84",
      displayName: "Lyon, Auvergne-Rhône-Alpes, France",
    })
    expect(await directory.resolve("region:CM.05")).toMatchObject({ kind: "region", countryCode: "CM" })
    expect(await directory.locate(48.8566, 2.3522)).toMatchObject({ countryCode: "FR", regionCode: "11" })
  }, 20_000)
})
