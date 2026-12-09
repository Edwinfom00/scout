import type { GeoJsonPosition } from "@/modules/geography/@types";
import type {
  GeographyDraftValues,
  LocationRole,
} from "@/modules/onboarding/hooks/geography-draft";
import { GLOBE_VIEW } from "@/modules/onboarding/constants/geography";

const EARTH_RADIUS_KM = 6371.0088;

type AreaProperties = {
  role: LocationRole;
  locationId: string;
  priority: string | null;
};

type AreaFeature = {
  type: "Feature";
  id: number;
  properties: AreaProperties;
  geometry: { type: "Polygon"; coordinates: GeoJsonPosition[][] };
};

export type AreaCollection = {
  type: "FeatureCollection";
  features: AreaFeature[];
};

type LineFeature = {
  type: "Feature";
  properties: Record<string, never>;
  geometry: { type: "LineString"; coordinates: GeoJsonPosition[] };
};

export type GraticuleCollection = {
  type: "FeatureCollection";
  features: LineFeature[];
};

export type GlobeMarker = {
  key: string;
  role: LocationRole;
  locationId: string;
  name: string;
  kind: string;
  priority: string | null;
  radiusKm: number | null;
  latitude: number;
  longitude: number;
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const toDegrees = (radians: number) => (radians * 180) / Math.PI;

export function geodesicCircle(
  latitude: number,
  longitude: number,
  radiusKm: number,
  steps: number = GLOBE_VIEW.circleSteps,
) {
  const angular = radiusKm / EARTH_RADIUS_KM;
  const lat = toRadians(latitude);
  const lon = toRadians(longitude);
  const ring: GeoJsonPosition[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const bearing = (2 * Math.PI * (step % steps)) / steps;
    const pointLat = Math.asin(
      Math.sin(lat) * Math.cos(angular) +
        Math.cos(lat) * Math.sin(angular) * Math.cos(bearing),
    );
    const pointLon =
      lon +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angular) * Math.cos(lat),
        Math.cos(angular) - Math.sin(lat) * Math.sin(pointLat),
      );
    ring.push([
      Number(toDegrees(pointLon).toFixed(5)),
      Number(toDegrees(pointLat).toFixed(5)),
    ]);
  }
  return ring;
}

export function areaCollectionOf(values: GeographyDraftValues): AreaCollection {
  const locations = [
    ...values.includes.map((location) => ({
      role: "include" as const,
      location,
      priority: location.priority,
    })),
    ...values.excludes.map((location) => ({
      role: "exclude" as const,
      location,
      priority: null,
    })),
  ];
  const features: AreaFeature[] = [];
  locations.forEach(({ role, location, priority }, index) => {
    const { latitude, longitude } = location.place;
    if (location.radiusKm === null || latitude === null || longitude === null)
      return;
    features.push({
      type: "Feature",
      id: index,
      properties: { role, locationId: location.id, priority },
      geometry: {
        type: "Polygon",
        coordinates: [geodesicCircle(latitude, longitude, location.radiusKm)],
      },
    });
  });
  return { type: "FeatureCollection", features };
}

export function markersOf(values: GeographyDraftValues): GlobeMarker[] {
  const markers: GlobeMarker[] = [];
  const add = (
    role: LocationRole,
    location:
      | GeographyDraftValues["includes"][number]
      | GeographyDraftValues["excludes"][number],
  ) => {
    const { latitude, longitude, kind, name } = location.place;
    if (latitude === null || longitude === null || kind === "country") return;
    markers.push({
      key: `${role}:${location.id}`,
      role,
      locationId: location.id,
      name,
      kind,
      priority: "priority" in location ? location.priority : null,
      radiusKm: location.radiusKm,
      latitude,
      longitude,
    });
  };
  values.includes.forEach((location) => add("include", location));
  values.excludes.forEach((location) => add("exclude", location));
  return markers;
}

export function graticuleOf(
  step: number = GLOBE_VIEW.graticuleStepDegrees,
): GraticuleCollection {
  const features: LineFeature[] = [];
  for (let longitude = -180; longitude < 180; longitude += step) {
    const coordinates: GeoJsonPosition[] = [];
    for (let latitude = -80; latitude <= 80; latitude += 4)
      coordinates.push([longitude, latitude]);
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates },
    });
  }
  for (let latitude = -80; latitude <= 80; latitude += step) {
    const coordinates: GeoJsonPosition[] = [];
    for (let longitude = -180; longitude <= 180; longitude += 4)
      coordinates.push([longitude, latitude]);
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates },
    });
  }
  return { type: "FeatureCollection", features };
}
