import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const RETIRED_COUNTRY_CODES = new Set(["AN", "CS"])

const [sourceDirectory, retrievedOn] = process.argv.slice(2)
if (!sourceDirectory || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedOn ?? "")) {
  console.error("Usage: node scripts/geography/build-place-reference.mjs <geonames-directory> <YYYY-MM-DD>")
  process.exit(1)
}

function rows(fileName) {
  return readFileSync(join(sourceDirectory, fileName), "utf8")
    .split(/\r?\n/)
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line) => line.split("\t"))
}

const countries = rows("countryInfo.txt")
  .filter(([code]) => /^[A-Z]{2}$/.test(code) && !RETIRED_COUNTRY_CODES.has(code))
  .map(([code, , , , name, , , , continent]) => [code, name.trim(), continent])
  .sort(([a], [b]) => a.localeCompare(b))

const countryCodes = new Set(countries.map(([code]) => code))

const regions = rows("admin1CodesASCII.txt")
  .map(([key, name]) => {
    const [countryCode, regionCode] = key.split(".")
    return [countryCode, regionCode, name.trim()]
  })
  .filter(([countryCode, regionCode, name]) => countryCodes.has(countryCode) && regionCode && name)
  .sort(([a, b], [c, d]) => a.localeCompare(c) || b.localeCompare(d))

const reference = {
  source: "GeoNames countryInfo.txt and admin1CodesASCII.txt",
  license: "CC BY 4.0",
  retrievedOn,
  countries,
  regions,
}

const target = join(process.cwd(), "src", "modules", "geography", "data", "place-reference.json")
writeFileSync(target, `${JSON.stringify(reference)}\n`, "utf8")
console.info(`Wrote ${countries.length} countries and ${regions.length} regions to ${target}`)
