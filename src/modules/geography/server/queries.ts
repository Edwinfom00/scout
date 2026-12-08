import "server-only"
import cities from "all-the-cities"
import type { PlaceSearchResult } from "@/modules/geography/@types"
import { buildPlaceIndex, searchPlaceIndex, type PlaceIndex } from "@/modules/geography/server/place-search"

let index: PlaceIndex | undefined

function getPlaceIndex(): PlaceIndex {
  index ??= buildPlaceIndex(
    cities.map((city) => ({
      id: String(city.cityId),
      city: city.name,
      countryCode: city.country,
      population: city.population,
      names: [city.name, ...city.altName.split(",")],
    })),
  )
  return index
}

export function searchPlaces(query: unknown): PlaceSearchResult {
  return searchPlaceIndex(getPlaceIndex(), query)
}
