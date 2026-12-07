export const AUTH_FIELD_FUNNEL = [
  { id: "read", value: 1284 },
  { id: "ranked", value: 12 },
  { id: "worth", value: 3 },
] as const

export const AUTH_FIELD_CARDINALS = [
  { id: "north", angle: 0 },
  { id: "east", angle: 90 },
  { id: "south", angle: 180 },
  { id: "west", angle: 270 },
] as const

export const AUTH_FIELD_RINGS = [0.28, 0.52, 0.76, 1] as const

export const AUTH_FIELD_TICK_COUNT = 72

export const AUTH_FIELD_SIGNALS = [
  { id: "lumen", angle: 40, distance: 0.55, strength: "strong", fit: 94, chipPlacement: "above" },
  { id: "northwind", angle: 145, distance: 0.7, strength: "strong", fit: 88, chipPlacement: "below" },
  { id: "fieldnote", angle: 235, distance: 0.45, strength: "strong", fit: 81, chipPlacement: "below" },
  { id: "faint-1", angle: 205, distance: 0.88, strength: "faint" },
  { id: "faint-2", angle: 330, distance: 0.84, strength: "faint" },
  { id: "faint-3", angle: 172, distance: 0.36, strength: "faint" },
  { id: "faint-4", angle: 78, distance: 0.92, strength: "faint" },
  { id: "faint-5", angle: 250, distance: 0.66, strength: "faint" },
] as const
