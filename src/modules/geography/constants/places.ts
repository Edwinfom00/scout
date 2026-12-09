export const PLACE_SEARCH_LIMITS = {
  queryMin: 2,
  queryMax: 80,
  results: 8,
} as const

export const PLACE_DATA_ATTRIBUTION = "GeoNames (CC BY 4.0)"

export const COUNTRY_SHAPES_ROUTE = "/api/geography/country-shapes"

export const COUNTRY_SHAPES_VERSION = "2026-12-09.2"

export const COUNTRY_SHAPES_ATTRIBUTION = "Natural Earth"

export const COUNTRY_SHAPES_CACHE_SECONDS = 7 * 24 * 60 * 60

export const CITY_POINTS_ROUTE = "/api/geography/cities"

export const CITY_POINT_TIERS = [
  { tier: 1, minPopulation: 2_000_000 },
  { tier: 2, minPopulation: 500_000 },
  { tier: 3, minPopulation: 100_000 },
] as const
