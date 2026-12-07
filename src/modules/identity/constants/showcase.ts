export const AUTH_FIELD_COPY = {
  label: "Field report",
  status: "Scanning",
  headline: "Your next role is already out there.",
  accent: "Scout finds the direction.",
  fitSuffix: "fit",
  funnel: [
    { value: "1,284", label: "openings read today" },
    { value: "12", label: "ranked for you" },
    { value: "3", label: "worth your time" },
  ],
} as const

export const AUTH_FIELD_CARDINALS = [
  { label: "N", angle: 0 },
  { label: "E", angle: 90 },
  { label: "S", angle: 180 },
  { label: "W", angle: 270 },
] as const

export const AUTH_FIELD_RINGS = [0.28, 0.52, 0.76, 1] as const

export const AUTH_FIELD_TICK_COUNT = 72

export const AUTH_FIELD_SIGNALS = [
  {
    id: "lumen",
    angle: 40,
    distance: 0.55,
    strength: "strong",
    role: "Senior Product Designer",
    place: "Lumen Labs · Remote",
    fit: 94,
    chipPlacement: "above",
  },
  {
    id: "northwind",
    angle: 145,
    distance: 0.7,
    strength: "strong",
    role: "Design Systems Lead",
    place: "Northwind · Berlin",
    fit: 88,
    chipPlacement: "below",
  },
  {
    id: "fieldnote",
    angle: 235,
    distance: 0.45,
    strength: "strong",
    role: "Staff UX Designer",
    place: "Fieldnote · Paris",
    fit: 81,
    chipPlacement: "below",
  },
  { id: "faint-1", angle: 205, distance: 0.88, strength: "faint" },
  { id: "faint-2", angle: 330, distance: 0.84, strength: "faint" },
  { id: "faint-3", angle: 172, distance: 0.36, strength: "faint" },
  { id: "faint-4", angle: 78, distance: 0.92, strength: "faint" },
  { id: "faint-5", angle: 250, distance: 0.66, strength: "faint" },
] as const
