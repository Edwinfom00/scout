export const GEOGRAPHIC_TARGET_SCHEMA_VERSION = 1

export const PLACE_DATA_VERSION = "geonames:all-the-cities-3.1.0+reference-2026-12-09"

export const SEARCHABLE_PLACE_KINDS = ["country", "region", "city"] as const

export const PLACE_KINDS = [...SEARCHABLE_PLACE_KINDS, "point"] as const

export const WORK_ARRANGEMENTS = ["onsite", "hybrid", "remote"] as const

export const PHYSICAL_ARRANGEMENTS = ["onsite", "hybrid"] as const

export const LOCATION_PRIORITIES = ["primary", "preferred", "acceptable"] as const

export const RELOCATION_STANCES = ["willing", "discuss", "unwilling", "unknown"] as const

export const RELOCATION_STANCES_WITH_COUNTRIES = ["willing", "discuss"] as const

export const WORK_AUTHORIZATION_STATUSES = ["authorized", "requires_sponsorship", "unknown"] as const

export const WORK_AUTHORIZATION_EVIDENCE = ["user_declared"] as const

export const UNKNOWN_SPONSORSHIP_HANDLING = ["review", "exclude"] as const

export const PLACE_LOCALES = ["en", "fr"] as const

export const GEOGRAPHY_LIMITS = {
  includes: 20,
  excludes: 20,
  remoteCountries: 60,
  relocationCountries: 60,
  workAuthorizations: 60,
  radiusKmMin: 1,
  radiusKmMax: 500,
  placeId: 64,
  coordinateDecimals: 4,
  pointLocateKm: 100,
} as const

export const PLACE_DIRECTORY_SEARCH_LIMITS = {
  queryMin: 2,
  queryMax: 80,
  results: 10,
} as const

export const PLACE_CACHE_LIMITS = {
  entries: 2000,
  ttlMs: 24 * 60 * 60 * 1000,
} as const

export const GEOGRAPHY_ISSUES = [
  "required",
  "invalid_value",
  "too_many",
  "unknown_country",
  "place_not_found",
  "invalid_coordinates",
  "radius_required",
  "radius_not_allowed",
  "radius_out_of_range",
  "arrangements_required",
  "arrangement_not_accepted",
  "location_required",
  "remote_countries_required",
  "remote_not_accepted",
  "relocation_countries_not_allowed",
  "duplicate_location",
  "duplicate_country",
  "conflicting_location",
] as const

export const GEOGRAPHY_ERRORS = [
  "invalid_input",
  "unauthenticated",
  "place_data_unavailable",
  "geography_store_unavailable",
] as const

export const GEOGRAPHIC_TARGET_SECTIONS = [
  "workArrangements",
  "includes",
  "excludes",
  "remote",
  "relocation",
  "workAuthorizations",
  "unknownSponsorship",
] as const

export const LOCATION_FIT_RULE_VERSION = "geography-fit.1"

export const EARTH_MEAN_RADIUS_KM = 6371.0088

export const KM_PER_DEGREE_LATITUDE = 111.32

export const GEOJSON_CIRCLE_STEPS = 64
