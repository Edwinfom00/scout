import "server-only"
import type { BoundingBox, GeoJsonPosition } from "@/modules/geography/@types"
import {
  EARTH_MEAN_RADIUS_KM,
  GEOGRAPHY_LIMITS,
  KM_PER_DEGREE_LATITUDE,
} from "@/modules/geography/constants/target"

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

const toDegrees = (radians: number) => (radians * 180) / Math.PI

export function isLatitude(value: number) {
  return Number.isFinite(value) && value >= -90 && value <= 90
}

export function isLongitude(value: number) {
  return Number.isFinite(value) && value >= -180 && value <= 180
}

export function roundCoordinate(value: number) {
  const factor = 10 ** GEOGRAPHY_LIMITS.coordinateDecimals
  const rounded = Math.round(value * factor) / factor
  return Object.is(rounded, -0) ? 0 : rounded
}

export function normalizeLongitude(longitude: number) {
  const wrapped = ((((longitude + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 && longitude > 0 ? 180 : wrapped
}

export function distanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const deltaLatitude = toRadians(to.latitude - from.latitude)
  const deltaLongitude = toRadians(to.longitude - from.longitude)
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(deltaLongitude / 2) ** 2
  return 2 * EARTH_MEAN_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)))
}

export function boundingBoxes(
  center: { latitude: number; longitude: number },
  radiusKm: number,
): BoundingBox[] {
  const latitudeDelta = radiusKm / KM_PER_DEGREE_LATITUDE
  const minLatitude = Math.max(-90, center.latitude - latitudeDelta)
  const maxLatitude = Math.min(90, center.latitude + latitudeDelta)
  const widestLatitude = Math.max(Math.abs(minLatitude), Math.abs(maxLatitude))
  const cosine = Math.cos(toRadians(widestLatitude))

  if (maxLatitude >= 90 || minLatitude <= -90 || cosine <= 0) {
    return [
      { minLatitude, maxLatitude, minLongitude: -180, maxLongitude: 180 },
    ]
  }

  const longitudeDelta = radiusKm / (KM_PER_DEGREE_LATITUDE * cosine)
  if (longitudeDelta >= 180)
    return [
      { minLatitude, maxLatitude, minLongitude: -180, maxLongitude: 180 },
    ]

  const west = center.longitude - longitudeDelta
  const east = center.longitude + longitudeDelta
  if (west < -180) {
    return [
      { minLatitude, maxLatitude, minLongitude: -180, maxLongitude: east },
      { minLatitude, maxLatitude, minLongitude: west + 360, maxLongitude: 180 },
    ]
  }
  if (east > 180) {
    return [
      { minLatitude, maxLatitude, minLongitude: west, maxLongitude: 180 },
      {
        minLatitude,
        maxLatitude,
        minLongitude: -180,
        maxLongitude: east - 360,
      },
    ]
  }
  return [{ minLatitude, maxLatitude, minLongitude: west, maxLongitude: east }]
}

export function isInsideBoxes(
  point: { latitude: number; longitude: number },
  boxes: readonly BoundingBox[],
) {
  return boxes.some(
    (box) =>
      point.latitude >= box.minLatitude &&
      point.latitude <= box.maxLatitude &&
      point.longitude >= box.minLongitude &&
      point.longitude <= box.maxLongitude,
  )
}

export function circleRing(
  center: { latitude: number; longitude: number },
  radiusKm: number,
  steps: number,
): GeoJsonPosition[] {
  const angularDistance = radiusKm / EARTH_MEAN_RADIUS_KM
  const latitude = toRadians(center.latitude)
  const longitude = toRadians(center.longitude)
  const ring: GeoJsonPosition[] = []

  for (let step = 0; step < steps; step += 1) {
    const bearing = (2 * Math.PI * step) / steps
    const pointLatitude = Math.asin(
      Math.sin(latitude) * Math.cos(angularDistance) +
        Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearing),
    )
    const pointLongitude =
      longitude +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latitude),
        Math.cos(angularDistance) -
          Math.sin(latitude) * Math.sin(pointLatitude),
      )
    ring.push([
      roundCoordinate(toDegrees(pointLongitude)),
      roundCoordinate(toDegrees(pointLatitude)),
    ])
  }

  ring.push(ring[0])
  return ring
}
