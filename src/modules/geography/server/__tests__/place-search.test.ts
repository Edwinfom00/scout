import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { buildPlaceIndex, searchPlaceIndex } from "@/modules/geography/server/place-search"

const INDEX = buildPlaceIndex([
  { id: "1", city: "Lyon", countryCode: "FR", regionCode: null, latitude: 0, longitude: 0, population: 472_317, names: ["Lyon", "Lyons"] },
  { id: "2", city: "Lyons", countryCode: "US", regionCode: null, latitude: 0, longitude: 0, population: 9_000, names: ["Lyons"] },
  { id: "3", city: "Saint-Étienne", countryCode: "FR", regionCode: null, latitude: 0, longitude: 0, population: 171_000, names: ["Saint-Étienne"] },
  { id: "4", city: "Lyon", countryCode: "FR", regionCode: null, latitude: 0, longitude: 0, population: 1_000, names: ["Lyon"] },
  { id: "5", city: "Douala", countryCode: "CM", regionCode: null, latitude: 0, longitude: 0, population: 2_446_945, names: ["Douala"] },
  { id: "6", city: "New York City", countryCode: "US", regionCode: null, latitude: 0, longitude: 0, population: 8_804_190, names: ["New York City", "New York"] },
])

function cities(query: unknown) {
  const result = searchPlaceIndex(INDEX, query)
  return result.ok ? result.value.map((place) => `${place.city}|${place.countryCode}`) : result.error
}

describe("searchPlaceIndex", () => {
  it("ranks exact names first, then prefixes, then word prefixes, by population", () => {
    expect(cities("lyon")).toEqual(["Lyon|FR", "Lyons|US"])
    expect(cities("york")).toEqual(["New York City|US"])
  })

  it("ignores case, accents, and punctuation", () => {
    expect(cities("saint etienne")).toEqual(["Saint-Étienne|FR"])
    expect(cities("  DOUALA ")).toEqual(["Douala|CM"])
  })

  it("collapses duplicates of the same city and country", () => {
    const result = searchPlaceIndex(INDEX, "lyon")
    expect(result.ok && result.value.filter((place) => place.city === "Lyon" && place.countryCode === "FR")).toHaveLength(1)
  })

  it("rejects queries that are too short, too long, or not text", () => {
    expect(cities("l")).toBe("invalid_input")
    expect(cities("x".repeat(81))).toBe("invalid_input")
    expect(cities(42)).toBe("invalid_input")
  })

  it("finds nothing for an unknown place", () => {
    expect(cities("atlantis")).toEqual([])
  })
})

describe("geography boundaries", () => {
  it("depends on no module other than identity", () => {
    const root = join(process.cwd(), "src", "modules", "geography")
    const files = (directory: string): string[] =>
      readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? entry.name === "__tests__"
            ? []
            : files(join(directory, entry.name))
          : [join(directory, entry.name)],
      )
    const imported = files(root).flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/from\s+"@\/modules\/([^/"]+)/g)].map((match) => match[1]),
    )
    expect(imported.filter((module) => module !== "geography" && module !== "identity")).toEqual([])
  })
})
