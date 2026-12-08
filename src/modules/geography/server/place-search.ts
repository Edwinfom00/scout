import "server-only"
import { z } from "zod"
import type { PlaceRecord, PlaceSearchResult, PlaceSuggestion } from "@/modules/geography/@types"
import { PLACE_SEARCH_LIMITS } from "@/modules/geography/constants/places"

export function foldPlaceName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

const placeQuerySchema = z
  .string()
  .transform(foldPlaceName)
  .pipe(z.string().min(PLACE_SEARCH_LIMITS.queryMin).max(PLACE_SEARCH_LIMITS.queryMax))

type IndexedPlace = PlaceRecord & { folded: readonly string[] }

export type PlaceIndex = readonly IndexedPlace[]

export function buildPlaceIndex(records: readonly PlaceRecord[]): PlaceIndex {
  return records
    .map((record) => ({ ...record, folded: [...new Set(record.names.map(foldPlaceName).filter(Boolean))] }))
    .sort((a, b) => b.population - a.population)
}

function matchRank(place: IndexedPlace, query: string) {
  let best = 3
  for (const name of place.folded) {
    if (name === query) return 0
    if (name.startsWith(query)) best = Math.min(best, 1)
    else if (name.includes(` ${query}`)) best = Math.min(best, 2)
  }
  return best
}

export function searchPlaceIndex(index: PlaceIndex, input: unknown): PlaceSearchResult {
  const parsed = placeQuerySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }
  const query = parsed.data

  const buckets: IndexedPlace[][] = [[], [], []]
  for (const place of index) {
    const rank = matchRank(place, query)
    if (rank < 3 && buckets[rank].length < PLACE_SEARCH_LIMITS.results) buckets[rank].push(place)
    if (buckets[0].length >= PLACE_SEARCH_LIMITS.results) break
  }

  const seen = new Set<string>()
  const results: PlaceSuggestion[] = []
  for (const place of buckets.flat()) {
    const key = `${foldPlaceName(place.city)}|${place.countryCode}`
    if (seen.has(key)) continue
    seen.add(key)
    results.push({ id: place.id, city: place.city, countryCode: place.countryCode })
    if (results.length === PLACE_SEARCH_LIMITS.results) break
  }
  return { ok: true, value: results }
}
