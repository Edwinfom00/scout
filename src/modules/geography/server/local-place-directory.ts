import "server-only"
import type {
  PlaceCandidate,
  PlaceDirectory,
  PlaceDirectorySearch,
  PlaceLocale,
  PlaceRecord,
  ResolvedPlace,
  SearchablePlaceKind,
} from "@/modules/geography/@types"
import { GEOGRAPHY_LIMITS, PLACE_DIRECTORY_SEARCH_LIMITS, PLACE_LOCALES } from "@/modules/geography/constants/target"
import { distanceKm, normalizeLongitude, roundCoordinate } from "@/modules/geography/server/geodesy"
import { foldPlaceName, type PlaceIndex } from "@/modules/geography/server/place-search"

export type PlaceReferenceData = {
  countries: readonly (readonly string[])[]
  regions: readonly (readonly string[])[]
}

type Anchor = { latitude: number; longitude: number } | null

type CountryEntry = { code: string; name: string; folded: readonly string[]; anchor: Anchor }

type RegionEntry = { countryCode: string; regionCode: string; name: string; folded: readonly string[]; anchor: Anchor }

type RankedCandidate = { rank: number; kindOrder: number; population: number; candidate: PlaceCandidate }

const KIND_ORDER: Record<SearchablePlaceKind, number> = { country: 0, region: 1, city: 2 }

const NO_MATCH = 3

const CITY_ID = /^city:(\d{1,12})$/

const REGION_ID = /^region:([A-Z]{2})\.([A-Za-z0-9]{1,20})$/

const COUNTRY_ID = /^country:([A-Z]{2})$/

function rankNames(names: readonly string[], query: string) {
  let best = NO_MATCH
  for (const name of names) {
    if (name === query) return 0
    if (name.startsWith(query)) best = Math.min(best, 1)
    else if (name.includes(` ${query}`)) best = Math.min(best, 2)
  }
  return best
}

function regionKey(countryCode: string, regionCode: string) {
  return `${countryCode}.${regionCode}`
}

function cellKey(latitude: number, longitude: number) {
  return `${Math.floor(latitude)}:${Math.floor(normalizeLongitude(longitude))}`
}

function countryDisplayNames(locale: PlaceLocale) {
  return new Intl.DisplayNames([locale], { type: "region", fallback: "none" })
}

export function createLocalPlaceDirectory(options: {
  cities: PlaceIndex
  reference: PlaceReferenceData
  version: string
}): PlaceDirectory {
  const displayNames = Object.fromEntries(PLACE_LOCALES.map((locale) => [locale, countryDisplayNames(locale)])) as Record<
    PlaceLocale,
    Intl.DisplayNames
  >

  const anchors = new Map<string, Anchor>()
  for (const city of options.cities) {
    if (!anchors.has(city.countryCode)) anchors.set(city.countryCode, city)
    if (city.regionCode !== null) {
      const key = regionKey(city.countryCode, city.regionCode)
      if (!anchors.has(key)) anchors.set(key, city)
    }
  }

  const countries = new Map<string, CountryEntry>()
  for (const [code, name] of options.reference.countries) {
    const names = [name, code, ...PLACE_LOCALES.map((locale) => displayNames[locale].of(code) ?? name)]
    countries.set(code, {
      code,
      name,
      folded: [...new Set(names.map(foldPlaceName).filter(Boolean))],
      anchor: anchors.get(code) ?? null,
    })
  }

  const regions = new Map<string, RegionEntry>()
  for (const [countryCode, regionCode, name] of options.reference.regions) {
    if (!countries.has(countryCode)) continue
    const key = regionKey(countryCode, regionCode)
    regions.set(key, { countryCode, regionCode, name, folded: [foldPlaceName(name)], anchor: anchors.get(key) ?? null })
  }

  const citiesById = new Map(options.cities.map((city) => [city.id, city]))

  let grid: Map<string, PlaceRecord[]> | undefined
  function getGrid() {
    if (grid) return grid
    grid = new Map()
    for (const city of options.cities) {
      const key = cellKey(city.latitude, city.longitude)
      const cell = grid.get(key)
      if (cell) cell.push(city)
      else grid.set(key, [city])
    }
    return grid
  }

  function countryName(code: string, locale: PlaceLocale) {
    return displayNames[locale].of(code) ?? countries.get(code)?.name ?? code
  }

  function regionOf(countryCode: string, regionCode: string | null) {
    return regionCode === null ? null : (regions.get(regionKey(countryCode, regionCode)) ?? null)
  }

  function countryPlace(entry: CountryEntry): ResolvedPlace {
    return {
      placeId: `country:${entry.code}`,
      kind: "country",
      name: entry.name,
      countryCode: entry.code,
      regionCode: null,
      latitude: entry.anchor?.latitude ?? null,
      longitude: entry.anchor?.longitude ?? null,
    }
  }

  function regionPlace(entry: RegionEntry): ResolvedPlace {
    return {
      placeId: `region:${regionKey(entry.countryCode, entry.regionCode)}`,
      kind: "region",
      name: entry.name,
      countryCode: entry.countryCode,
      regionCode: entry.regionCode,
      latitude: entry.anchor?.latitude ?? null,
      longitude: entry.anchor?.longitude ?? null,
    }
  }

  function cityPlace(city: PlaceRecord): ResolvedPlace {
    return {
      placeId: `city:${city.id}`,
      kind: "city",
      name: city.city,
      countryCode: city.countryCode,
      regionCode: regionOf(city.countryCode, city.regionCode) ? city.regionCode : null,
      latitude: city.latitude,
      longitude: city.longitude,
    }
  }

  function searchCountries(request: PlaceDirectorySearch, query: string): RankedCandidate[] {
    const results: RankedCandidate[] = []
    for (const entry of countries.values()) {
      if (request.countryCode !== null && entry.code !== request.countryCode) continue
      const rank = rankNames(entry.folded, query)
      if (rank === NO_MATCH) continue
      const name = countryName(entry.code, request.locale)
      results.push({
        rank,
        kindOrder: KIND_ORDER.country,
        population: 0,
        candidate: { ...countryPlace(entry), kind: "country", displayName: name, countryName: name, regionName: null, population: null },
      })
    }
    return results
  }

  function searchRegions(request: PlaceDirectorySearch, query: string): RankedCandidate[] {
    const results: RankedCandidate[] = []
    for (const entry of regions.values()) {
      if (request.countryCode !== null && entry.countryCode !== request.countryCode) continue
      const rank = rankNames(entry.folded, query)
      if (rank === NO_MATCH) continue
      const country = countryName(entry.countryCode, request.locale)
      results.push({
        rank,
        kindOrder: KIND_ORDER.region,
        population: 0,
        candidate: {
          ...regionPlace(entry),
          kind: "region",
          displayName: `${entry.name}, ${country}`,
          countryName: country,
          regionName: entry.name,
          population: null,
        },
      })
    }
    return results
  }

  function searchCities(request: PlaceDirectorySearch, query: string): RankedCandidate[] {
    const limit = PLACE_DIRECTORY_SEARCH_LIMITS.results
    const buckets: PlaceRecord[][] = [[], [], []]
    for (const city of options.cities) {
      if (request.countryCode !== null && city.countryCode !== request.countryCode) continue
      const rank = rankNames(city.folded, query)
      if (rank < NO_MATCH && buckets[rank].length < limit) buckets[rank].push(city)
      if (buckets[0].length >= limit) break
    }

    const seen = new Set<string>()
    const results: RankedCandidate[] = []
    buckets.forEach((bucket, rank) => {
      for (const city of bucket) {
        const key = `${foldPlaceName(city.city)}|${city.countryCode}|${city.regionCode ?? ""}`
        if (seen.has(key)) continue
        seen.add(key)
        const place = cityPlace(city)
        const country = countryName(city.countryCode, request.locale)
        const region = regionOf(city.countryCode, city.regionCode)?.name ?? null
        results.push({
          rank,
          kindOrder: KIND_ORDER.city,
          population: city.population,
          candidate: {
            ...place,
            kind: "city",
            displayName: [city.city, region, country].filter(Boolean).join(", "),
            countryName: country,
            regionName: region,
            population: city.population,
          },
        })
      }
    })
    return results
  }

  async function search(request: PlaceDirectorySearch): Promise<readonly PlaceCandidate[]> {
    const query = foldPlaceName(request.query)
    if (query.length < PLACE_DIRECTORY_SEARCH_LIMITS.queryMin) return []
    const kinds = new Set(request.kinds)
    const ranked = [
      ...(kinds.has("country") ? searchCountries(request, query) : []),
      ...(kinds.has("region") ? searchRegions(request, query) : []),
      ...(kinds.has("city") ? searchCities(request, query) : []),
    ]
    return ranked
      .sort((a, b) => a.rank - b.rank || a.kindOrder - b.kindOrder || b.population - a.population)
      .slice(0, PLACE_DIRECTORY_SEARCH_LIMITS.results)
      .map((entry) => entry.candidate)
  }

  async function resolve(placeId: string): Promise<ResolvedPlace | null> {
    const country = COUNTRY_ID.exec(placeId)
    if (country) {
      const entry = countries.get(country[1])
      return entry ? countryPlace(entry) : null
    }
    const region = REGION_ID.exec(placeId)
    if (region) {
      const entry = regions.get(regionKey(region[1], region[2]))
      return entry ? regionPlace(entry) : null
    }
    const city = CITY_ID.exec(placeId)
    if (city) {
      const record = citiesById.get(city[1])
      return record ? cityPlace(record) : null
    }
    return null
  }

  function nearestCity(latitude: number, longitude: number) {
    const cells = getGrid()
    const cosine = Math.max(Math.cos((latitude * Math.PI) / 180), 0.01)
    const longitudeSpan = Math.min(180, Math.ceil(GEOGRAPHY_LIMITS.pointLocateKm / (111.32 * cosine)))
    const latitudeSpan = Math.ceil(GEOGRAPHY_LIMITS.pointLocateKm / 111.32)
    let best: { city: PlaceRecord; distance: number } | null = null

    for (let latitudeOffset = -latitudeSpan; latitudeOffset <= latitudeSpan; latitudeOffset += 1) {
      for (let longitudeOffset = -longitudeSpan; longitudeOffset <= longitudeSpan; longitudeOffset += 1) {
        const cell = cells.get(cellKey(latitude + latitudeOffset, longitude + longitudeOffset))
        if (!cell) continue
        for (const city of cell) {
          const distance = distanceKm({ latitude, longitude }, city)
          if (distance <= GEOGRAPHY_LIMITS.pointLocateKm && (best === null || distance < best.distance)) {
            best = { city, distance }
          }
        }
      }
    }
    return best?.city ?? null
  }

  async function locate(latitude: number, longitude: number): Promise<ResolvedPlace> {
    const roundedLatitude = roundCoordinate(latitude)
    const roundedLongitude = roundCoordinate(longitude)
    const nearest = nearestCity(roundedLatitude, roundedLongitude)
    return {
      placeId: `point:${roundedLatitude},${roundedLongitude}`,
      kind: "point",
      name: nearest?.city ?? `${roundedLatitude}, ${roundedLongitude}`,
      countryCode: nearest?.countryCode ?? null,
      regionCode: nearest && regionOf(nearest.countryCode, nearest.regionCode) ? nearest.regionCode : null,
      latitude: roundedLatitude,
      longitude: roundedLongitude,
    }
  }

  return {
    version: options.version,
    search,
    resolve,
    locate,
    isCountry: (countryCode) => countries.has(countryCode),
  }
}
