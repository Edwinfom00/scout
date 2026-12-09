import "server-only"
import type { GeographicArea, GeographicPrefilter, GeographicTargetContent } from "@/modules/geography/@types"
import { LOCATION_FIT_RULE_VERSION } from "@/modules/geography/constants/target"
import { boundingBoxes } from "@/modules/geography/server/geodesy"

function uniqueSorted(values: Iterable<string>) {
  return [...new Set(values)].sort()
}

export function toGeographicPrefilter(target: GeographicTargetContent): GeographicPrefilter {
  const acceptsPhysical = target.workArrangements.some((arrangement) => arrangement !== "remote")
  const countryCodes: string[] = []
  const regions = new Map<string, { countryCode: string; regionCode: string }>()
  const cityPlaceIds: string[] = []
  const areas: GeographicArea[] = []

  for (const location of target.includes) {
    const { place } = location
    if (place.kind === "country" && place.countryCode !== null) countryCodes.push(place.countryCode)
    if (place.kind === "region" && place.countryCode !== null && place.regionCode !== null) {
      regions.set(`${place.countryCode}.${place.regionCode}`, {
        countryCode: place.countryCode,
        regionCode: place.regionCode,
      })
    }
    if (place.kind === "city" && location.radiusKm === null) cityPlaceIds.push(place.placeId)
    if (location.radiusKm !== null && place.latitude !== null && place.longitude !== null) {
      const center = { latitude: place.latitude, longitude: place.longitude }
      areas.push({ locationId: location.id, ...center, radiusKm: location.radiusKm, boxes: boundingBoxes(center, location.radiusKm) })
    }
  }

  const relocation = target.relocation
  const relocationCountryCodes =
    relocation.stance === "willing" || relocation.stance === "discuss"
      ? relocation.countries.length === 0
        ? ("any" as const)
        : uniqueSorted(relocation.countries)
      : null

  return {
    ruleVersion: LOCATION_FIT_RULE_VERSION,
    arrangements: target.workArrangements,
    physical: acceptsPhysical
      ? {
          countryCodes: uniqueSorted(countryCodes),
          regions: [...regions.values()].sort((a, b) =>
            `${a.countryCode}.${a.regionCode}`.localeCompare(`${b.countryCode}.${b.regionCode}`),
          ),
          cityPlaceIds: uniqueSorted(cityPlaceIds),
          areas,
          relocationCountryCodes,
        }
      : null,
    remoteEligibleCountries: target.remote ? uniqueSorted(target.remote.eligibleCountries) : null,
    excludedCountryCodes: uniqueSorted(
      target.excludes.flatMap((location) =>
        location.place.kind === "country" && location.place.countryCode !== null ? [location.place.countryCode] : [],
      ),
    ),
  }
}
