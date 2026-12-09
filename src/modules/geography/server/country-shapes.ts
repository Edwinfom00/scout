import "server-only"
import { COUNTRY_SHAPES_CACHE_SECONDS } from "@/modules/geography/constants/places"
import countryShapes from "@/modules/geography/data/country-shapes.json"

export function respondWithCountryShapes(): Response {
  const { type, features } = countryShapes
  return Response.json(
    { type, features },
    {
      headers: {
        "Cache-Control": `public, max-age=${COUNTRY_SHAPES_CACHE_SECONDS}, stale-while-revalidate=${COUNTRY_SHAPES_CACHE_SECONDS}`,
      },
    },
  )
}
