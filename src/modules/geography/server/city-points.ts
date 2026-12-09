import "server-only"
import { CITY_POINT_TIERS, COUNTRY_SHAPES_CACHE_SECONDS } from "@/modules/geography/constants/places"
import { getPlaceIndex } from "@/modules/geography/server/place-data"

export type CityPointFeature = {
  type: "Feature"
  properties: { placeId: string; name: string; countryCode: string; tier: number; population: number }
  geometry: { type: "Point"; coordinates: [number, number] }
}

export type CityPointCollection = { type: "FeatureCollection"; features: CityPointFeature[] }

let collection: CityPointCollection | undefined

function minPopulation() {
  return Math.min(...CITY_POINT_TIERS.map((tier) => tier.minPopulation))
}

function tierOf(population: number) {
  return CITY_POINT_TIERS.find((tier) => population >= tier.minPopulation)?.tier ?? CITY_POINT_TIERS.length
}

function round(value: number) {
  return Math.round(value * 1000) / 1000
}

export function getCityPoints(): CityPointCollection {
  collection ??= {
    type: "FeatureCollection",
    features: getPlaceIndex()
      .filter((place) => place.population >= minPopulation())
      .map((place) => ({
        type: "Feature" as const,
        properties: {
          placeId: `city:${place.id}`,
          name: place.city,
          countryCode: place.countryCode,
          tier: tierOf(place.population),
          population: place.population,
        },
        geometry: { type: "Point" as const, coordinates: [round(place.longitude), round(place.latitude)] as [number, number] },
      })),
  }
  return collection
}

export function respondWithCityPoints(): Response {
  return Response.json(getCityPoints(), {
    headers: {
      "Cache-Control": `public, max-age=${COUNTRY_SHAPES_CACHE_SECONDS}, stale-while-revalidate=${COUNTRY_SHAPES_CACHE_SECONDS}`,
    },
  })
}
