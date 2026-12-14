import type {
  ExcludedLocation,
  GeographicTargetContent,
  IncludedLocation,
  LocationPriority,
  PhysicalArrangement,
  ResolvedPlace,
  WorkArrangement,
} from "@/modules/geography/@types"
import { PHYSICAL_ARRANGEMENTS, RELOCATION_STANCES_WITH_COUNTRIES } from "@/modules/geography/constants/target"

export type PlacesDraft = Omit<GeographicTargetContent, "schemaVersion" | "remote"> & {
  remoteCountries: readonly string[]
}

export type PlaceList = "includes" | "excludes"

export function toPlacesDraft(target: GeographicTargetContent | null): PlacesDraft {
  return {
    workArrangements: target?.workArrangements ?? [],
    includes: target?.includes ?? [],
    excludes: target?.excludes ?? [],
    remoteCountries: target?.remote?.eligibleCountries ?? [],
    relocation: target?.relocation ?? { stance: "unknown", countries: [] },
    workAuthorizations: target?.workAuthorizations ?? [],
    unknownSponsorship: target?.unknownSponsorship ?? "review",
  }
}

function physicalOf(arrangements: readonly WorkArrangement[]): PhysicalArrangement[] {
  return PHYSICAL_ARRANGEMENTS.filter((arrangement) => arrangements.includes(arrangement))
}

export function toggleArrangement(draft: PlacesDraft, arrangement: WorkArrangement): PlacesDraft {
  const has = draft.workArrangements.includes(arrangement)
  const workArrangements = has
    ? draft.workArrangements.filter((value) => value !== arrangement)
    : [...draft.workArrangements, arrangement]
  const physical = physicalOf(workArrangements)
  return {
    ...draft,
    workArrangements,
    includes: draft.includes.map((location) => {
      const kept = location.arrangements.filter((value) => physical.includes(value))
      return { ...location, arrangements: kept.length > 0 ? kept : physical }
    }),
  }
}

function samePlace(a: ResolvedPlace, b: ResolvedPlace) {
  return a.placeId === b.placeId
}

export function addPlace(draft: PlacesDraft, list: PlaceList, place: ResolvedPlace, id: string): PlacesDraft {
  if (list === "includes") {
    if (draft.includes.some((location) => samePlace(location.place, place))) return draft
    const location: IncludedLocation = {
      id,
      place,
      radiusKm: null,
      priority: draft.includes.length === 0 ? "primary" : "preferred",
      arrangements: physicalOf(draft.workArrangements),
    }
    return { ...draft, includes: [...draft.includes, location] }
  }
  if (draft.excludes.some((location) => samePlace(location.place, place))) return draft
  const location: ExcludedLocation = { id, place, radiusKm: null }
  return { ...draft, excludes: [...draft.excludes, location] }
}

export function removePlace(draft: PlacesDraft, list: PlaceList, id: string): PlacesDraft {
  if (list === "includes") return { ...draft, includes: draft.includes.filter((location) => location.id !== id) }
  return { ...draft, excludes: draft.excludes.filter((location) => location.id !== id) }
}

export function setPriority(draft: PlacesDraft, id: string, priority: LocationPriority): PlacesDraft {
  return {
    ...draft,
    includes: draft.includes.map((location) => (location.id === id ? { ...location, priority } : location)),
  }
}

export function toggleLocationArrangement(draft: PlacesDraft, id: string, arrangement: PhysicalArrangement): PlacesDraft {
  return {
    ...draft,
    includes: draft.includes.map((location) => {
      if (location.id !== id) return location
      const has = location.arrangements.includes(arrangement)
      const arrangements = has
        ? location.arrangements.filter((value) => value !== arrangement)
        : [...location.arrangements, arrangement]
      return { ...location, arrangements }
    }),
  }
}

export function toggleRemoteCountry(draft: PlacesDraft, countryCode: string): PlacesDraft {
  const has = draft.remoteCountries.includes(countryCode)
  return {
    ...draft,
    remoteCountries: has
      ? draft.remoteCountries.filter((code) => code !== countryCode)
      : [...draft.remoteCountries, countryCode],
  }
}

function placeReference(place: ResolvedPlace) {
  if (place.kind === "point" && place.latitude !== null && place.longitude !== null) {
    return { latitude: place.latitude, longitude: place.longitude }
  }
  return { placeId: place.placeId }
}

export function toTargetInput(draft: PlacesDraft) {
  const relocationAllowsCountries = (RELOCATION_STANCES_WITH_COUNTRIES as readonly string[]).includes(
    draft.relocation.stance,
  )
  return {
    workArrangements: [...draft.workArrangements],
    includes: draft.includes.map((location) => ({
      id: location.id,
      place: placeReference(location.place),
      radiusKm: location.radiusKm,
      priority: location.priority,
      arrangements: [...location.arrangements],
    })),
    excludes: draft.excludes.map((location) => ({
      id: location.id,
      place: placeReference(location.place),
      radiusKm: location.radiusKm,
    })),
    remote: draft.workArrangements.includes("remote") ? { eligibleCountries: [...draft.remoteCountries] } : null,
    relocation: {
      stance: draft.relocation.stance,
      countries: relocationAllowsCountries ? [...draft.relocation.countries] : [],
    },
    workAuthorizations: draft.workAuthorizations.map(({ countryCode, status }) => ({ countryCode, status })),
    unknownSponsorship: draft.unknownSponsorship,
  }
}
