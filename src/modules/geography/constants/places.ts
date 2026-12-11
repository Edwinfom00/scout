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
