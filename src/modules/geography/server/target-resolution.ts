import "server-only"
import type {
  ExcludedLocation,
  GeographicTargetContent,
  GeographyIssues,
  IncludedLocation,
  PlaceDirectory,
  ResolvedPlace,
  WorkArrangement,
} from "@/modules/geography/@types"
import {
  GEOGRAPHIC_TARGET_SCHEMA_VERSION,
  RELOCATION_STANCES_WITH_COUNTRIES,
} from "@/modules/geography/constants/target"
import { isLatitude, isLongitude } from "@/modules/geography/server/geodesy"
import type {
  GeographicTargetInput,
  PlaceReferenceInput,
} from "@/modules/geography/validators/geographic-target"

export type TargetResolution =
  | { ok: true; target: GeographicTargetContent }
  | { ok: false; issues: GeographyIssues }

const POINT_ID = /^point:(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/

const AREA_KINDS = new Set(["city", "point"])

async function resolveReference(
  directory: PlaceDirectory,
  reference: PlaceReferenceInput,
): Promise<ResolvedPlace | null> {
  if ("latitude" in reference)
    return directory.locate(reference.latitude, reference.longitude)
  const point = POINT_ID.exec(reference.placeId)
  if (point) {
    const latitude = Number(point[1])
    const longitude = Number(point[2])
    return isLatitude(latitude) && isLongitude(longitude)
      ? directory.locate(latitude, longitude)
      : null
  }
  return directory.resolve(reference.placeId)
}

function checkRadius(
  issues: GeographyIssues,
  path: string,
  place: ResolvedPlace,
  radiusKm: number | null,
) {
  if (!AREA_KINDS.has(place.kind) && radiusKm !== null)
    issues[`${path}.radiusKm`] ??= "radius_not_allowed"
  if (place.kind === "point" && radiusKm === null)
    issues[`${path}.radiusKm`] ??= "radius_required"
}

function locationKey(place: ResolvedPlace, radiusKm: number | null) {
  return `${place.placeId}|${radiusKm ?? ""}`
}

function checkCountries(
  issues: GeographyIssues,
  path: string,
  codes: readonly string[],
  directory: PlaceDirectory,
) {
  codes.forEach((code, index) => {
    if (!directory.isCountry(code))
      issues[`${path}.${index}`] ??= "unknown_country"
  })
}

export async function resolveGeographicTarget(
  input: GeographicTargetInput,
  directory: PlaceDirectory,
): Promise<TargetResolution> {
  const issues: GeographyIssues = {}
  const accepted = new Set<WorkArrangement>(input.workArrangements)
  const acceptsPhysical = accepted.has("onsite") || accepted.has("hybrid")

  const includePlaces = await Promise.all(
    input.includes.map((location) =>
      resolveReference(directory, location.place),
    ),
  )
  const excludePlaces = await Promise.all(
    input.excludes.map((location) =>
      resolveReference(directory, location.place),
    ),
  )

  const includes: IncludedLocation[] = []
  const includeKeys = new Set<string>()
  const includePlaceIds = new Set<string>()
  const locationIds = new Set<string>()

  input.includes.forEach((location, index) => {
    const path = `includes.${index}`
    const place = includePlaces[index]
    if (locationIds.has(location.id))
      issues[`${path}.id`] ??= "duplicate_location"
    locationIds.add(location.id)
    if (place === null) {
      issues[`${path}.place`] ??= "place_not_found"
      return
    }
    checkRadius(issues, path, place, location.radiusKm)
    if (
      location.arrangements.some((arrangement) => !accepted.has(arrangement))
    ) {
      issues[`${path}.arrangements`] ??= "arrangement_not_accepted"
    }
    const key = locationKey(place, location.radiusKm)
    if (includeKeys.has(key)) issues[`${path}.place`] ??= "duplicate_location"
    includeKeys.add(key)
    includePlaceIds.add(place.placeId)
    includes.push({ ...location, place })
  })

  const excludes: ExcludedLocation[] = []
  const excludeKeys = new Set<string>()

  input.excludes.forEach((location, index) => {
    const path = `excludes.${index}`
    const place = excludePlaces[index]
    if (locationIds.has(location.id))
      issues[`${path}.id`] ??= "duplicate_location"
    locationIds.add(location.id)
    if (place === null) {
      issues[`${path}.place`] ??= "place_not_found"
      return
    }
    checkRadius(issues, path, place, location.radiusKm)
    const key = locationKey(place, location.radiusKm)
    if (excludeKeys.has(key)) issues[`${path}.place`] ??= "duplicate_location"
    excludeKeys.add(key)
    if (includePlaceIds.has(place.placeId))
      issues[`${path}.place`] ??= "conflicting_location"
    excludes.push({ ...location, place })
  })

  if (acceptsPhysical && input.includes.length === 0)
    issues.includes ??= "location_required"

  if (accepted.has("remote")) {
    if (input.remote === null || input.remote.eligibleCountries.length === 0) {
      issues["remote.eligibleCountries"] ??= "remote_countries_required"
    } else {
      checkCountries(
        issues,
        "remote.eligibleCountries",
        input.remote.eligibleCountries,
        directory,
      )
    }
  } else if (input.remote !== null) {
    issues.remote ??= "remote_not_accepted"
  }

  const relocationAllowsCountries = (
    RELOCATION_STANCES_WITH_COUNTRIES as readonly string[]
  ).includes(input.relocation.stance)
  if (!relocationAllowsCountries && input.relocation.countries.length > 0) {
    issues["relocation.countries"] ??= "relocation_countries_not_allowed"
  }
  checkCountries(
    issues,
    "relocation.countries",
    input.relocation.countries,
    directory,
  )

  const authorizedCountries = new Set<string>()
  input.workAuthorizations.forEach((authorization, index) => {
    const path = `workAuthorizations.${index}.countryCode`
    if (!directory.isCountry(authorization.countryCode))
      issues[path] ??= "unknown_country"
    if (authorizedCountries.has(authorization.countryCode))
      issues[path] ??= "duplicate_country"
    authorizedCountries.add(authorization.countryCode)
  })

  if (Object.keys(issues).length > 0) return { ok: false, issues }

  return {
    ok: true,
    target: {
      schemaVersion: GEOGRAPHIC_TARGET_SCHEMA_VERSION,
      workArrangements: input.workArrangements,
      includes,
      excludes,
      remote: input.remote,
      relocation: input.relocation,
      workAuthorizations: [...input.workAuthorizations]
        .sort((a, b) => a.countryCode.localeCompare(b.countryCode))
        .map((authorization) => ({
          ...authorization,
          evidence: "user_declared" as const,
        })),
      unknownSponsorship: input.unknownSponsorship,
    },
  }
}
