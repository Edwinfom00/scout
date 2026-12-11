export const GEOGRAPHY_DRAFT_STORAGE_KEY = "scout.onboarding.geography-draft"

export const GEOGRAPHY_DRAFT_DEFAULTS = {
  workArrangements: ["onsite", "hybrid"],
  relocationStance: "unknown",
  unknownSponsorship: "review",
  priority: "preferred",
  pointRadiusKm: 25,
} as const

export const GEOGRAPHY_RADIUS_PRESETS_KM = [10, 25, 50, 100, 250] as const

export const GEOGRAPHY_SEARCH_DEBOUNCE_MS = 200

export const GEOGRAPHY_MAP_MODES = ["include", "remote", "exclude"] as const

export const MAP_VIEW = {
  center: [10, 25] as [number, number],
  zoom: 1,
  minZoom: 0.5,
  maxZoom: 9,
  focusZoom: { country: 3.4, region: 5, city: 7.4, point: 7.4 },
  flyDurationMs: 1400,
  labelZoom: { 1: 1.6, 2: 2.6, 3: 3.8 },
  graticuleStepDegrees: 20,
  circleSteps: 72,
} as const

export const MAP_COLORS = {
  ocean: "#071a2c",
  land: "#1e2d36",
  border: "#38505f",
  graticule: "#123049",
  include: "#5b8bff",
  includeFill: "#24489c",
  remote: "#2dd4bf",
  remoteFill: "#145f5c",
  exclude: "#f87171",
  excludeFill: "#6e2a31",
} as const

export const MAP_LAYER_IDS = {
  countriesFill: "countries-fill",
  countriesLine: "countries-line",
  graticule: "graticule",
  areasFill: "areas-fill",
  areasLine: "areas-line",
} as const

export const MAP_SOURCE_IDS = {
  countries: "countries",
  graticule: "graticule",
  areas: "areas",
} as const

export const GEOGRAPHY_SECTIONS = ["targets", "arrangement", "mobility", "sponsorship"] as const
