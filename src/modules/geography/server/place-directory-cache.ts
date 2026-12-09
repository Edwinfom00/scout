import "server-only"
import type { PlaceDirectory, PlaceDirectorySearch } from "@/modules/geography/@types"
import { foldPlaceName } from "@/modules/geography/server/place-search"

type CacheEntry = { value: unknown; expiresAt: number }

export type PlaceCacheOptions = {
  entries: number
  ttlMs: number
  clock?: () => number
}

function searchKey(request: PlaceDirectorySearch) {
  return JSON.stringify([
    "search",
    foldPlaceName(request.query),
    [...request.kinds].sort(),
    request.countryCode,
    request.locale,
  ])
}

export function withPlaceDirectoryCache(directory: PlaceDirectory, options: PlaceCacheOptions): PlaceDirectory {
  const clock = options.clock ?? Date.now
  const entries = new Map<string, CacheEntry>()
  const inFlight = new Map<string, Promise<unknown>>()

  function read(key: string): { hit: true; value: unknown } | { hit: false } {
    const entry = entries.get(key)
    if (!entry) return { hit: false }
    if (entry.expiresAt <= clock()) {
      entries.delete(key)
      return { hit: false }
    }
    entries.delete(key)
    entries.set(key, entry)
    return { hit: true, value: entry.value }
  }

  function write(key: string, value: unknown) {
    entries.delete(key)
    entries.set(key, { value, expiresAt: clock() + options.ttlMs })
    while (entries.size > options.entries) {
      const oldest = entries.keys().next().value
      if (oldest === undefined) break
      entries.delete(oldest)
    }
  }

  function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const found = read(key)
    if (found.hit) return Promise.resolve(found.value as T)
    const pending = inFlight.get(key)
    if (pending) return pending as Promise<T>
    const request = load()
      .then((value) => {
        write(key, value)
        return value
      })
      .finally(() => {
        inFlight.delete(key)
      })
    inFlight.set(key, request)
    return request
  }

  return {
    version: directory.version,
    search: (request) => cached(searchKey(request), () => directory.search(request)),
    resolve: (placeId) => cached(JSON.stringify(["resolve", placeId]), () => directory.resolve(placeId)),
    locate: (latitude, longitude) =>
      cached(JSON.stringify(["locate", latitude, longitude]), () => directory.locate(latitude, longitude)),
    isCountry: (countryCode) => directory.isCountry(countryCode),
  }
}
