import "server-only"
import cities from "all-the-cities"
import type { PlaceDirectory } from "@/modules/geography/@types"
import { PLACE_CACHE_LIMITS, PLACE_DATA_VERSION } from "@/modules/geography/constants/target"
import placeReference from "@/modules/geography/data/place-reference.json"
import { createLocalPlaceDirectory } from "@/modules/geography/server/local-place-directory"
import { withPlaceDirectoryCache } from "@/modules/geography/server/place-directory-cache"
import { buildPlaceIndex, type PlaceIndex } from "@/modules/geography/server/place-search"

let index: PlaceIndex | undefined

let directory: PlaceDirectory | undefined

export function getPlaceIndex(): PlaceIndex {
  index ??= buildPlaceIndex(
    cities.map((city) => ({
      id: String(city.cityId),
      city: city.name,
      countryCode: city.country,
      regionCode: city.adminCode === "" ? null : city.adminCode,
      population: city.population,
      latitude: city.loc.coordinates[1],
      longitude: city.loc.coordinates[0],
      names: [city.name, ...city.altName.split(",")],
    })),
  )
  return index
}

export function getPlaceDirectory(): PlaceDirectory {
  directory ??= withPlaceDirectoryCache(
    createLocalPlaceDirectory({ cities: getPlaceIndex(), reference: placeReference, version: PLACE_DATA_VERSION }),
    PLACE_CACHE_LIMITS,
  )
  return directory
}
