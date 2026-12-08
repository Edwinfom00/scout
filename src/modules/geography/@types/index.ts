export type PlaceSuggestion = {
  id: string
  city: string
  countryCode: string
}

export type PlaceRecord = {
  id: string
  city: string
  countryCode: string
  population: number
  names: readonly string[]
}

export type PlaceSearchResult = { ok: true; value: readonly PlaceSuggestion[] } | { ok: false; error: "invalid_input" | "unauthenticated" }
