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
  worldBounds: [
    [-168, -56],
    [190, 76],
  ] as [[number, number], [number, number]],
  fitMaxZoom: 5,
  minZoom: 0.5,
  maxZoom: 9,
  focusZoom: { country: 3.4, region: 5, city: 7.4, point: 7.4 },
  flyDurationMs: 1400,
  labelZoom: { 1: 1.6, 2: 2.6, 3: 3.8 },
  graticuleStepDegrees: 20,
  circleSteps: 72,
} as const

const DARK_MAP_PALETTE = {
  ocean: "#0b1622",
  land: "#22313d",
  landHover: "#2f4556",
  border: "#3e5568",
  graticule: "#152536",
  include: "#6b97ff",
  includeFill: "#2f57b8",
  remote: "#2dd4bf",
  remoteFill: "#17736d",
  exclude: "#f87171",
  excludeFill: "#8a3039",
} as const

export type MapPalette = { readonly [Color in keyof typeof DARK_MAP_PALETTE]: string }

export const MAP_PALETTES = {
  dark: DARK_MAP_PALETTE,
  light: {
    ocean: "#dbe7f1",
    land: "#f8fafc",
    landHover: "#e9eff6",
    border: "#b4c2d0",
    graticule: "#cad8e5",
    include: "#2f5fe0",
    includeFill: "#c3d3fb",
    remote: "#0f8f83",
    remoteFill: "#b4e8e1",
    exclude: "#d93636",
    excludeFill: "#f8caca",
  },
} as const satisfies Record<"dark" | "light", MapPalette>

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
