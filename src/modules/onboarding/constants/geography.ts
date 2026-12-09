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

export const GEOGRAPHY_PICK_TOOLS = ["country", "pin"] as const

export const GLOBE_VIEW = {
  center: [20, 22] as [number, number],
  zoom: 1.35,
  minZoom: 0.6,
  maxZoom: 9,
  focusZoom: { country: 3.4, region: 5, city: 7.4, point: 7.4 },
  flyDurationMs: 1800,
  spinDegreesPerSecond: 3,
  spinMaxZoom: 3,
  spinResumeDelayMs: 4000,
  labelZoom: { 1: 2.1, 2: 3, 3: 4.2 },
  cityZoom: { 1: 2.8, 2: 3.8, 3: 5 },
  cityLabelLimit: 70,
  graticuleStepDegrees: 20,
  circleSteps: 72,
} as const

export const GLOBE_COLORS = {
  ocean: "#071a2c",
  land: "#1e2d36",
  landHover: "#2b3f4b",
  border: "#38505f",
  graticule: "#123049",
  city: "#e2e8f0",
  include: "#5b8bff",
  includeFill: "#24489c",
  remote: "#2dd4bf",
  remoteFill: "#145f5c",
  exclude: "#f87171",
  excludeFill: "#6e2a31",
  sky: "rgba(0, 0, 0, 0)",
  horizon: "#1b4f8a",
  fog: "rgba(0, 0, 0, 0)",
} as const

export const GLOBE_LAYER_IDS = {
  countriesFill: "countries-fill",
  countriesLine: "countries-line",
  graticule: "graticule",
  areasFill: "areas-fill",
  areasLine: "areas-line",
  cities: "cities",
} as const

export const GLOBE_SOURCE_IDS = {
  countries: "countries",
  graticule: "graticule",
  areas: "areas",
  cities: "cities",
} as const

export const GEOGRAPHY_SECTIONS = ["targets", "arrangement", "mobility", "sponsorship"] as const
