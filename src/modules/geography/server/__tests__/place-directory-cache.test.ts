import { describe, expect, it } from "vitest"
import type { PlaceDirectory, PlaceDirectorySearch } from "@/modules/geography/@types"
import { withPlaceDirectoryCache } from "@/modules/geography/server/place-directory-cache"

const SEARCH: PlaceDirectorySearch = { query: "Lyon", kinds: ["city"], countryCode: null, locale: "en" }

function countingDirectory(options: { fail?: () => boolean } = {}) {
  const calls = { search: 0, resolve: 0, locate: 0 }
  const directory: PlaceDirectory = {
    version: "counting:1",
    async search() {
      calls.search += 1
      if (options.fail?.()) throw new Error("down")
      return []
    },
    async resolve(placeId) {
      calls.resolve += 1
      return { placeId, kind: "city", name: placeId, countryCode: "FR", regionCode: null, latitude: 1, longitude: 2 }
    },
    async locate(latitude, longitude) {
      calls.locate += 1
      return { placeId: `point:${latitude},${longitude}`, kind: "point", name: "", countryCode: null, regionCode: null, latitude, longitude }
    },
    isCountry: () => true,
  }
  return { directory, calls }
}

describe("withPlaceDirectoryCache", () => {
  it("reuses results for equivalent queries without tenant attribution", async () => {
    const { directory, calls } = countingDirectory()
    const cached = withPlaceDirectoryCache(directory, { entries: 10, ttlMs: 1000, clock: () => 0 })
    await cached.search(SEARCH)
    await cached.search({ ...SEARCH, query: "  LYON " })
    await cached.search({ ...SEARCH, kinds: ["city"] })
    expect(calls.search).toBe(1)
    await cached.search({ ...SEARCH, locale: "fr" })
    expect(calls.search).toBe(2)
  })

  it("caches resolution and location lookups", async () => {
    const { directory, calls } = countingDirectory()
    const cached = withPlaceDirectoryCache(directory, { entries: 10, ttlMs: 1000, clock: () => 0 })
    await cached.resolve("city:1")
    await cached.resolve("city:1")
    await cached.locate(1, 2)
    await cached.locate(1, 2)
    expect(calls).toMatchObject({ resolve: 1, locate: 1 })
    expect(cached.version).toBe("counting:1")
  })

  it("expires entries after the time to live", async () => {
    let now = 0
    const { directory, calls } = countingDirectory()
    const cached = withPlaceDirectoryCache(directory, { entries: 10, ttlMs: 1000, clock: () => now })
    await cached.resolve("city:1")
    now = 999
    await cached.resolve("city:1")
    now = 1000
    await cached.resolve("city:1")
    expect(calls.resolve).toBe(2)
  })

  it("evicts the least recently used entry", async () => {
    const { directory, calls } = countingDirectory()
    const cached = withPlaceDirectoryCache(directory, { entries: 2, ttlMs: 1000, clock: () => 0 })
    await cached.resolve("city:1")
    await cached.resolve("city:2")
    await cached.resolve("city:1")
    await cached.resolve("city:3")
    await cached.resolve("city:1")
    expect(calls.resolve).toBe(3)
    await cached.resolve("city:2")
    expect(calls.resolve).toBe(4)
  })

  it("shares one in-flight request and never caches failures", async () => {
    let failing = true
    const { directory, calls } = countingDirectory({ fail: () => failing })
    const cached = withPlaceDirectoryCache(directory, { entries: 10, ttlMs: 1000, clock: () => 0 })
    const results = await Promise.allSettled([cached.search(SEARCH), cached.search(SEARCH)])
    expect(results.map((result) => result.status)).toEqual(["rejected", "rejected"])
    expect(calls.search).toBe(1)
    failing = false
    await cached.search(SEARCH)
    await cached.search(SEARCH)
    expect(calls.search).toBe(2)
  })
})
