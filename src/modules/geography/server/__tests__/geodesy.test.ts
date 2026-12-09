import { describe, expect, it } from "vitest"
import {
  boundingBoxes,
  circleRing,
  distanceKm,
  isInsideBoxes,
  normalizeLongitude,
  roundCoordinate,
} from "@/modules/geography/server/geodesy"

const LYON = { latitude: 45.74846, longitude: 4.84671 }
const PARIS = { latitude: 48.85341, longitude: 2.3488 }

describe("distanceKm", () => {
  it("computes the great-circle distance on the mean Earth radius", () => {
    expect(distanceKm(LYON, PARIS)).toBeGreaterThan(390)
    expect(distanceKm(LYON, PARIS)).toBeLessThan(394)
    expect(distanceKm(LYON, LYON)).toBe(0)
  })

  it("is symmetric and handles the antimeridian", () => {
    const west = { latitude: 0, longitude: 179.9 }
    const east = { latitude: 0, longitude: -179.9 }
    expect(distanceKm(west, east)).toBeCloseTo(distanceKm(east, west), 9)
    expect(distanceKm(west, east)).toBeLessThan(23)
  })
})

describe("bounding boxes", () => {
  it("contains every point inside the radius", () => {
    const boxes = boundingBoxes(LYON, 50)
    expect(boxes).toHaveLength(1)
    for (const [latitude, longitude] of circleRing(LYON, 49.9, 32).map(([lon, lat]) => [lat, lon])) {
      expect(isInsideBoxes({ latitude, longitude }, boxes)).toBe(true)
    }
    expect(isInsideBoxes(PARIS, boxes)).toBe(false)
  })

  it("splits a box that crosses the antimeridian", () => {
    const boxes = boundingBoxes({ latitude: -18.14, longitude: 179.8 }, 100)
    expect(boxes).toHaveLength(2)
    expect(isInsideBoxes({ latitude: -18.14, longitude: -179.6 }, boxes)).toBe(true)
    expect(isInsideBoxes({ latitude: -18.14, longitude: 179.5 }, boxes)).toBe(true)
    expect(isInsideBoxes({ latitude: -18.14, longitude: 170 }, boxes)).toBe(false)
  })

  it("covers every longitude near a pole", () => {
    expect(boundingBoxes({ latitude: 89.5, longitude: 10 }, 100)).toEqual([
      { minLatitude: expect.any(Number), maxLatitude: 90, minLongitude: -180, maxLongitude: 180 },
    ])
  })
})

describe("circleRing", () => {
  it("returns a closed ring whose vertices lie on the radius", () => {
    const ring = circleRing(LYON, 30, 64)
    expect(ring).toHaveLength(65)
    expect(ring[0]).toEqual(ring[64])
    for (const [longitude, latitude] of ring) {
      expect(distanceKm(LYON, { latitude, longitude })).toBeCloseTo(30, 0)
    }
  })
})

describe("coordinate helpers", () => {
  it("rounds to four decimals without negative zero", () => {
    expect(roundCoordinate(45.748464)).toBe(45.7485)
    expect(Object.is(roundCoordinate(-0.00001), 0)).toBe(true)
  })

  it("wraps longitudes into the -180 to 180 range", () => {
    expect(normalizeLongitude(190)).toBe(-170)
    expect(normalizeLongitude(-190)).toBe(170)
    expect(normalizeLongitude(180)).toBe(180)
  })
})
