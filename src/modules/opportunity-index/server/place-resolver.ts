import type { ExtractedLocation, OpportunityPlace, PlaceResolver } from "@/modules/opportunity-index/@types"
import { foldKey } from "@/modules/opportunity-index/server/normalization/text"

export type PlaceLookupCandidate = {
  placeId: string
  name: string
  countryCode: string | null
  regionCode: string | null
  latitude: number | null
  longitude: number | null
  population: number | null
}

export type PlaceLookup = {
  version: string
  search(request: {
    query: string
    kinds: readonly ("country" | "region" | "city")[]
    countryCode: string | null
    locale: "en"
  }): Promise<readonly PlaceLookupCandidate[]>
  isCountry(countryCode: string): boolean
}

const COUNTRY_ALIASES: Readonly<Record<string, string>> = {
  usa: "US",
  "u s a": "US",
  "u s": "US",
  "united states of america": "US",
  america: "US",
  uk: "GB",
  "u k": "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "great britain": "GB",
  uae: "AE",
  holland: "NL",
  "the netherlands": "NL",
  deutschland: "DE",
  "south korea": "KR",
  korea: "KR",
  czechia: "CZ",
  "ivory coast": "CI",
  "cote d ivoire": "CI",
  cameroun: "CM",
  "drc": "CD",
}

const RESOLUTION_CACHE_LIMIT = 5_000

const DOMINANCE_RATIO = 5

const MINIMUM_QUERY = 2

const MAXIMUM_QUERY = 80

function unresolved(label: string): OpportunityPlace {
  return { label, placeId: null, countryCode: null, regionCode: null, latitude: null, longitude: null, resolution: "unresolved" }
}

function queryable(value: string | null): value is string {
  return value !== null && value.trim().length >= MINIMUM_QUERY && value.trim().length <= MAXIMUM_QUERY
}

export function createPlaceResolver(lookup: PlaceLookup): PlaceResolver {
  const cache = new Map<string, Promise<OpportunityPlace>>()
  const countryCache = new Map<string, string | null>()

  function countryCode(text: string): string | null {
    const folded = foldKey(text)
    if (folded === "") return null
    if (countryCache.has(folded)) return countryCache.get(folded) ?? null
    let code: string | null = COUNTRY_ALIASES[folded] ?? null
    const upper = text.trim().toUpperCase()
    if (code === null && /^[A-Z]{2}$/.test(upper) && lookup.isCountry(upper)) code = upper
    countryCache.set(folded, code)
    return code
  }

  async function countryByName(text: string | null): Promise<string | null> {
    if (!queryable(text)) return null
    const direct = countryCode(text)
    if (direct !== null) return direct
    const folded = foldKey(text)
    const candidates = await lookup.search({ query: text.trim(), kinds: ["country"], countryCode: null, locale: "en" })
    const exact = candidates.find((candidate) => foldKey(candidate.name) === folded)
    const code = exact?.countryCode ?? null
    countryCache.set(folded, code)
    return code
  }

  function countryPlace(label: string, code: string): OpportunityPlace {
    return { label, placeId: `country:${code}`, countryCode: code, regionCode: null, latitude: null, longitude: null, resolution: "country_only" }
  }

  async function resolveUncached(location: ExtractedLocation): Promise<OpportunityPlace> {
    const label = location.label
    const knownCountry = location.countryCode && lookup.isCountry(location.countryCode.toUpperCase()) ? location.countryCode.toUpperCase() : null
    const country = knownCountry ?? (await countryByName(location.countryText))

    if (location.city !== null && location.countryText === location.city && country !== null) return countryPlace(label, country)
    if (!queryable(location.city)) return country === null ? unresolved(label) : countryPlace(label, country)

    const folded = foldKey(location.city)
    const candidates = (await lookup.search({ query: location.city.trim(), kinds: ["city"], countryCode: country, locale: "en" })).filter(
      (candidate) => foldKey(candidate.name) === folded,
    )
    if (candidates.length === 0) return country === null ? unresolved(label) : countryPlace(label, country)

    const ranked = [...candidates].sort((a, b) => (b.population ?? 0) - (a.population ?? 0))
    const top = ranked[0]
    const second = ranked[1]
    const dominant = second === undefined || (top.population ?? 0) >= DOMINANCE_RATIO * Math.max(1, second.population ?? 0)
    if (country === null && !dominant) return unresolved(label)

    return {
      label,
      placeId: top.placeId,
      countryCode: top.countryCode,
      regionCode: top.regionCode,
      latitude: top.latitude,
      longitude: top.longitude,
      resolution: country === null ? "inferred" : "exact",
    }
  }

  return {
    version: lookup.version,
    countryCode: countryByName,
    resolve(location) {
      const key = [location.label, location.city, location.region, location.countryText, location.countryCode].join("|")
      const cached = cache.get(key)
      if (cached) return cached
      if (cache.size >= RESOLUTION_CACHE_LIMIT) cache.clear()
      const pending = resolveUncached(location)
      cache.set(key, pending)
      return pending
    },
  }
}
