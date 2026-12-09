import type { PlaceRecord } from "@/modules/geography/@types"
import { createLocalPlaceDirectory } from "@/modules/geography/server/local-place-directory"
import { buildPlaceIndex } from "@/modules/geography/server/place-search"

export const FIXTURE_VERSION = "fixture:1"

export const FIXTURE_CITIES: PlaceRecord[] = [
  { id: "2996944", city: "Lyon", countryCode: "FR", regionCode: "84", population: 472_317, latitude: 45.74846, longitude: 4.84671, names: ["Lyon", "Lyons"] },
  { id: "2988507", city: "Paris", countryCode: "FR", regionCode: "11", population: 2_138_551, latitude: 48.85341, longitude: 2.3488, names: ["Paris"] },
  { id: "2982652", city: "Villeurbanne", countryCode: "FR", regionCode: "84", population: 150_659, latitude: 45.76601, longitude: 4.8795, names: ["Villeurbanne"] },
  { id: "2950159", city: "Berlin", countryCode: "DE", regionCode: "16", population: 3_426_354, latitude: 52.52437, longitude: 13.41053, names: ["Berlin"] },
  { id: "2867714", city: "Munich", countryCode: "DE", regionCode: "02", population: 1_260_391, latitude: 48.13743, longitude: 11.57549, names: ["Munich", "München"] },
  { id: "2232593", city: "Douala", countryCode: "CM", regionCode: "05", population: 2_446_945, latitude: 4.04827, longitude: 9.70428, names: ["Douala"] },
  { id: "4517009", city: "Paris", countryCode: "US", regionCode: "KY", population: 9_846, latitude: 38.2098, longitude: -84.25299, names: ["Paris"] },
  { id: "2198148", city: "Suva", countryCode: "FJ", regionCode: "C", population: 77_366, latitude: -18.14161, longitude: 178.44149, names: ["Suva"] },
  { id: "2198150", city: "Matei", countryCode: "FJ", regionCode: "N", population: 1_000, latitude: -16.69, longitude: -179.88, names: ["Matei"] },
]

export const FIXTURE_REFERENCE = {
  countries: [
    ["CM", "Cameroon", "AF"],
    ["DE", "Germany", "EU"],
    ["FJ", "Fiji", "OC"],
    ["FR", "France", "EU"],
    ["US", "United States", "NA"],
  ],
  regions: [
    ["CM", "05", "Littoral"],
    ["DE", "02", "Bavaria"],
    ["DE", "16", "Land Berlin"],
    ["FJ", "C", "Central"],
    ["FJ", "N", "Northern"],
    ["FR", "11", "Île-de-France"],
    ["FR", "84", "Auvergne-Rhône-Alpes"],
    ["US", "KY", "Kentucky"],
  ],
}

export function createFixtureDirectory() {
  return createLocalPlaceDirectory({
    cities: buildPlaceIndex(FIXTURE_CITIES),
    reference: FIXTURE_REFERENCE,
    version: FIXTURE_VERSION,
  })
}
