import type { ExtractedListing, ExtractedLocation, OpportunityPlace, PlaceResolver } from "@/modules/opportunity-index/@types"
import { foldKey } from "@/modules/opportunity-index/server/normalization/text"

type CityFixture = { id: string; name: string; countryCode: string; regionCode: string | null; latitude: number; longitude: number; population: number }

export const CITY_FIXTURES: readonly CityFixture[] = [
  { id: "2988507", name: "Paris", countryCode: "FR", regionCode: "11", latitude: 48.8534, longitude: 2.3488, population: 2_138_551 },
  { id: "4717560", name: "Paris", countryCode: "US", regionCode: "TX", latitude: 33.6609, longitude: -95.5555, population: 24_782 },
  { id: "2950159", name: "Berlin", countryCode: "DE", regionCode: "16", latitude: 52.5244, longitude: 13.4105, population: 3_426_354 },
  { id: "2643743", name: "London", countryCode: "GB", regionCode: "ENG", latitude: 51.5085, longitude: -0.1257, population: 8_961_989 },
  { id: "6058560", name: "London", countryCode: "CA", regionCode: "08", latitude: 42.9834, longitude: -81.233, population: 346_765 },
  { id: "5391959", name: "San Francisco", countryCode: "US", regionCode: "CA", latitude: 37.7749, longitude: -122.4194, population: 864_816 },
  { id: "5128581", name: "New York City", countryCode: "US", regionCode: "NY", latitude: 40.7143, longitude: -74.006, population: 8_804_190 },
  { id: "2220957", name: "Yaoundé", countryCode: "CM", regionCode: "11", latitude: 3.8667, longitude: 11.5167, population: 2_765_568 },
  { id: "2232593", name: "Douala", countryCode: "CM", regionCode: "05", latitude: 4.0483, longitude: 9.7043, population: 2_446_945 },
  { id: "2759794", name: "Amsterdam", countryCode: "NL", regionCode: "07", latitude: 52.374, longitude: 4.8897, population: 741_636 },
  { id: "3117735", name: "Madrid", countryCode: "ES", regionCode: "29", latitude: 40.4165, longitude: -3.7026, population: 3_255_944 },
]

const COUNTRY_NAMES: Readonly<Record<string, string>> = {
  france: "FR",
  germany: "DE",
  "united kingdom": "GB",
  "united states": "US",
  canada: "CA",
  cameroon: "CM",
  netherlands: "NL",
  spain: "ES",
  europe: "",
}

export function createFixtureResolver(): PlaceResolver {
  async function countryCode(text: string) {
    const folded = foldKey(text)
    const upper = text.trim().toUpperCase()
    if (/^[A-Z]{2}$/.test(upper) && Object.values(COUNTRY_NAMES).includes(upper)) return upper
    if (folded === "usa" || folded === "us") return "US"
    if (folded === "uk") return "GB"
    const code = COUNTRY_NAMES[folded]
    return code ? code : null
  }

  async function resolve(location: ExtractedLocation): Promise<OpportunityPlace> {
    const label = location.label
    const country = location.countryCode ?? (location.countryText ? await countryCode(location.countryText) : null)
    if (location.city && location.city === location.countryText && country) {
      return { label, placeId: `country:${country}`, countryCode: country, regionCode: null, latitude: null, longitude: null, resolution: "country_only" }
    }
    const matches = CITY_FIXTURES.filter(
      (city) => location.city !== null && foldKey(city.name) === foldKey(location.city) && (country === null || city.countryCode === country),
    ).sort((a, b) => b.population - a.population)
    if (matches.length === 0) {
      if (country) return { label, placeId: `country:${country}`, countryCode: country, regionCode: null, latitude: null, longitude: null, resolution: "country_only" }
      return { label, placeId: null, countryCode: null, regionCode: null, latitude: null, longitude: null, resolution: "unresolved" }
    }
    const top = matches[0]
    return {
      label,
      placeId: `city:${top.id}`,
      countryCode: top.countryCode,
      regionCode: top.regionCode,
      latitude: top.latitude,
      longitude: top.longitude,
      resolution: country ? "exact" : "inferred",
    }
  }

  return { version: "fixture", resolve, countryCode }
}

export function labelLocation(label: string): ExtractedLocation {
  return { label, city: null, region: null, countryText: null, countryCode: null }
}

const DESIGNER_DESCRIPTION = `
<p>Northwind is building payment infrastructure for small businesses across Europe.</p>
<h3>What you'll do</h3>
<ul><li>Own the end-to-end design of our merchant onboarding flows</li><li>Run user research with merchants in France and Germany</li><li>Contribute to our design system</li></ul>
<h3>Requirements</h3>
<ul><li>5+ years of experience in product design</li><li>Expert in Figma and prototyping</li><li>Fluent in French and English</li><li>Experience with design systems</li></ul>
<h3>Nice to have</h3>
<ul><li>Experience with React or HTML/CSS</li></ul>
<p>Salary: €65,000 – €80,000 per year. We are unable to provide visa sponsorship for this role.</p>
`

export function listing(overrides: Partial<ExtractedListing> = {}): ExtractedListing {
  return {
    listingKey: "4001",
    sourceUrl: "https://boards.greenhouse.io/northwind/jobs/4001?gh_src=abc",
    applicationUrl: null,
    title: "Senior Product Designer (m/f/d)",
    organization: "Northwind GmbH",
    organizationWebsite: "https://www.northwind.example/careers",
    descriptionHtml: DESIGNER_DESCRIPTION,
    descriptionText: null,
    locations: [labelLocation("Paris, France")],
    workplaceText: "Hybrid",
    remoteFlag: null,
    employmentText: "Full-time",
    department: "Design",
    compensation: null,
    publishedAt: "2026-12-01T09:00:00Z",
    updatedAt: "2026-12-10T09:00:00Z",
    raw: { id: 4001 },
    ...overrides,
  }
}

export const NOW = new Date("2026-12-15T12:00:00Z")
