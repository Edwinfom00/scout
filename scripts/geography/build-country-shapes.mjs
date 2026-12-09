import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const COORDINATE_DECIMALS = 2

const [sourceFile, retrievedOn] = process.argv.slice(2)
if (!sourceFile || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedOn ?? "")) {
  console.error("Usage: node scripts/geography/build-country-shapes.mjs <ne_50m_admin_0_countries.geojson> <YYYY-MM-DD>")
  process.exit(1)
}

const scale = 10 ** COORDINATE_DECIMALS

function roundRing(ring) {
  const rounded = []
  for (const [longitude, latitude] of ring) {
    const point = [Math.round(longitude * scale) / scale, Math.round(latitude * scale) / scale]
    const previous = rounded.at(-1)
    if (!previous || previous[0] !== point[0] || previous[1] !== point[1]) rounded.push(point)
  }
  return rounded.length >= 4 ? rounded : null
}

function polygonsOf(geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates
  return polygons
    .map((polygon) => polygon.map(roundRing).filter((ring) => ring !== null))
    .filter((polygon) => polygon.length > 0)
}

function countryCodeOf(properties) {
  const code = properties.ISO_A2_EH
  return /^[A-Z]{2}$/.test(code) ? code : ""
}

const source = JSON.parse(readFileSync(sourceFile, "utf8"))
const byCode = new Map()
const unassigned = []

for (const feature of source.features) {
  const code = countryCodeOf(feature.properties)
  const polygons = polygonsOf(feature.geometry)
  if (code === "") unassigned.push(polygons)
  else byCode.set(code, [...(byCode.get(code) ?? []), ...polygons])
}

function ringArea(ring) {
  let area = 0
  let longitude = 0
  let latitude = 0
  for (let index = 0; index < ring.length - 1; index += 1) {
    const [x1, y1] = ring[index]
    const [x2, y2] = ring[index + 1]
    const cross = x1 * y2 - x2 * y1
    area += cross
    longitude += (x1 + x2) * cross
    latitude += (y1 + y2) * cross
  }
  if (area === 0) return { area: 0, longitude: ring[0][0], latitude: ring[0][1] }
  return { area: Math.abs(area / 2), longitude: longitude / (3 * area), latitude: latitude / (3 * area) }
}

function labelOf(polygons) {
  const rings = polygons.map((polygon) => ringArea(polygon[0]))
  const largest = rings.reduce((best, ring) => (ring.area > best.area ? ring : best))
  const scaledArea = largest.area * Math.cos((largest.latitude * Math.PI) / 180)
  const rank = scaledArea > 60 ? 1 : scaledArea > 6 ? 2 : 3
  const round = (value) => Math.round(value * 100) / 100
  return { labelLongitude: round(largest.longitude), labelLatitude: round(largest.latitude), labelRank: rank }
}

function toFeature(code, polygons) {
  return {
    type: "Feature",
    properties: { code, ...labelOf(polygons) },
    geometry: { type: "MultiPolygon", coordinates: polygons },
  }
}

const features = [
  ...[...byCode.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([code, polygons]) => toFeature(code, polygons)),
  ...unassigned.map((polygons) => toFeature("", polygons)),
]

const shapes = {
  source: "Natural Earth 1:50m Admin 0 Countries",
  license: "Public domain",
  retrievedOn,
  type: "FeatureCollection",
  features,
}

const target = join(process.cwd(), "src", "modules", "geography", "data", "country-shapes.json")
writeFileSync(target, `${JSON.stringify(shapes)}\n`, "utf8")
console.info(`Wrote ${byCode.size} countries and ${unassigned.length} unassigned areas to ${target}`)
