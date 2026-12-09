import "server-only"
import type {
  GeographicFeature,
  GeographicFeatureCollection,
  GeographicTargetContent,
  LocationPriority,
  PhysicalArrangement,
  ResolvedPlace,
} from "@/modules/geography/@types"
import { GEOJSON_CIRCLE_STEPS } from "@/modules/geography/constants/target"
import { circleRing } from "@/modules/geography/server/geodesy"

type FeatureSource = {
  role: "include" | "exclude"
  id: string
  place: ResolvedPlace
  radiusKm: number | null
  priority: LocationPriority | null
  arrangements: readonly PhysicalArrangement[]
}

function featuresOf(source: FeatureSource): GeographicFeature[] {
  const { place } = source
  if (place.latitude === null || place.longitude === null) return []
  const center = { latitude: place.latitude, longitude: place.longitude }
  const properties = {
    role: source.role,
    locationId: source.id,
    kind: place.kind,
    placeId: place.placeId,
    name: place.name,
    countryCode: place.countryCode,
    regionCode: place.regionCode,
    radiusKm: source.radiusKm,
    priority: source.priority,
    arrangements: source.arrangements,
  }

  const features: GeographicFeature[] = [
    {
      type: "Feature",
      id: `${source.role}:${source.id}:center`,
      geometry: { type: "Point", coordinates: [place.longitude, place.latitude] },
      properties: { ...properties, shape: "center" },
    },
  ]

  if (source.radiusKm !== null) {
    features.push({
      type: "Feature",
      id: `${source.role}:${source.id}:radius`,
      geometry: { type: "Polygon", coordinates: [circleRing(center, source.radiusKm, GEOJSON_CIRCLE_STEPS)] },
      properties: { ...properties, shape: "radius" },
    })
  }
  return features
}

export function toGeographicFeatureCollection(target: GeographicTargetContent): GeographicFeatureCollection {
  return {
    type: "FeatureCollection",
    features: [
      ...target.includes.flatMap((location) =>
        featuresOf({
          role: "include",
          id: location.id,
          place: location.place,
          radiusKm: location.radiusKm,
          priority: location.priority,
          arrangements: location.arrangements,
        }),
      ),
      ...target.excludes.flatMap((location) =>
        featuresOf({
          role: "exclude",
          id: location.id,
          place: location.place,
          radiusKm: location.radiusKm,
          priority: null,
          arrangements: [],
        }),
      ),
    ],
  }
}
