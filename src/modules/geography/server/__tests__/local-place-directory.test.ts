import { describe, expect, it } from "vitest"
import type { PlaceDirectorySearch } from "@/modules/geography/@types"
import { searchDirectoryPlaces } from "@/modules/geography/server/place-directory-search"
import { createFixtureDirectory, FIXTURE_VERSION } from "@/modules/geography/server/__tests__/geography-fixtures"

const directory = createFixtureDirectory()

function request(query: string, overrides: Partial<PlaceDirectorySearch> = {}): PlaceDirectorySearch {
  return { query, kinds: ["country", "region", "city"], countryCode: null, locale: "en", ...overrides }
}

async function ids(query: string, overrides: Partial<PlaceDirectorySearch> = {}) {
  return (await directory.search(request(query, overrides))).map((candidate) => candidate.placeId)
}

describe("local place directory search", () => {
  it("finds countries by English name, French name, and code", async () => {
    expect(await ids("germany")).toEqual(["country:DE"])
    expect(await ids("allemagne")).toEqual(["country:DE"])
    expect(await ids("fr", { kinds: ["country"] })).toEqual(["country:FR"])
  })

  it("localizes country display names", async () => {
    const [germany] = await directory.search(request("germany", { locale: "fr" }))
    expect(germany).toMatchObject({ kind: "country", displayName: "Allemagne", name: "Germany", countryCode: "DE" })
  })

  it("finds regions with their country and an anchor coordinate", async () => {
    const [region] = await directory.search(request("auvergne"))
    expect(region).toMatchObject({
      placeId: "region:FR.84",
      kind: "region",
      displayName: "Auvergne-Rhône-Alpes, France",
      countryCode: "FR",
      regionCode: "84",
      latitude: 45.74846,
      longitude: 4.84671,
    })
  })

  it("finds cities ignoring accents, with region and country in the display name", async () => {
    const [munich] = await directory.search(request("munchen"))
    expect(munich).toMatchObject({ placeId: "city:2867714", displayName: "Munich, Bavaria, Germany", population: 1_260_391 })
  })

  it("ranks exact names first and larger places first", async () => {
    expect(await ids("paris")).toEqual(["city:2988507", "city:4517009"])
  })

  it("filters by kind and country", async () => {
    expect(await ids("paris", { countryCode: "US" })).toEqual(["city:4517009"])
    expect(await ids("berlin", { kinds: ["region"] })).toEqual(["region:DE.16"])
  })

  it("returns nothing for short or unknown queries", async () => {
    expect(await ids("p")).toEqual([])
    expect(await ids("atlantis")).toEqual([])
  })
})

describe("local place directory resolution", () => {
  it("resolves country, region, and city identifiers", async () => {
    expect(await directory.resolve("country:CM")).toMatchObject({ kind: "country", name: "Cameroon", countryCode: "CM" })
    expect(await directory.resolve("region:DE.02")).toMatchObject({ kind: "region", name: "Bavaria", regionCode: "02" })
    expect(await directory.resolve("city:2996944")).toEqual({
      placeId: "city:2996944",
      kind: "city",
      name: "Lyon",
      countryCode: "FR",
      regionCode: "84",
      latitude: 45.74846,
      longitude: 4.84671,
    })
  })

  it("returns null for unknown or malformed identifiers", async () => {
    for (const placeId of ["country:ZZ", "region:FR.99", "city:1", "city:lyon", "lyon", "country:fr"]) {
      expect(await directory.resolve(placeId)).toBeNull()
    }
  })

  it("locates a point at the nearest city and rounds coordinates", async () => {
    expect(await directory.locate(45.7712345, 4.8701234)).toEqual({
      placeId: "point:45.7712,4.8701",
      kind: "point",
      name: "Villeurbanne",
      countryCode: "FR",
      regionCode: "84",
      latitude: 45.7712,
      longitude: 4.8701,
    })
  })

  it("locates a point across the antimeridian", async () => {
    expect(await directory.locate(-16.7, 179.95)).toMatchObject({ name: "Matei", countryCode: "FJ", regionCode: "N" })
  })

  it("keeps a remote point without a country", async () => {
    expect(await directory.locate(-40, -30)).toEqual({
      placeId: "point:-40,-30",
      kind: "point",
      name: "-40, -30",
      countryCode: null,
      regionCode: null,
      latitude: -40,
      longitude: -30,
    })
  })

  it("knows its countries and data version", () => {
    expect(directory.isCountry("FR")).toBe(true)
    expect(directory.isCountry("ZZ")).toBe(false)
    expect(directory.version).toBe(FIXTURE_VERSION)
  })
})

describe("searchDirectoryPlaces", () => {
  it("validates the request and applies defaults", async () => {
    const result = await searchDirectoryPlaces(directory, { query: "  lyon " })
    expect(result.ok && result.value.map((candidate) => candidate.placeId)).toEqual(["city:2996944"])
  })

  it("rejects invalid requests", async () => {
    for (const input of [
      { query: "l" },
      { query: "x".repeat(81) },
      { query: "lyon", kinds: [] },
      { query: "lyon", kinds: ["street"] },
      { query: "lyon", countryCode: "fra" },
      { query: "lyon", locale: "de" },
      { query: "lyon", tenantId: "x" },
      "lyon",
    ]) {
      expect(await searchDirectoryPlaces(directory, input)).toEqual({ ok: false, error: "invalid_input" })
    }
  })

  it("reports place data failures without throwing", async () => {
    const failing = { ...directory, search: async () => Promise.reject(new Error("down")) }
    expect(await searchDirectoryPlaces(failing, { query: "lyon" })).toEqual({ ok: false, error: "place_data_unavailable" })
  })
})
