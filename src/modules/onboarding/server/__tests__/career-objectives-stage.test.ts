import { describe, expect, it } from "vitest"
import type { GeographicTargetContent } from "@/modules/geography/@types"
import type { CurrencyRecord } from "@/modules/targeting/@types"
import {
  flagCountryOf,
  toCareerObjectivesSuggestions,
  toCurrencyChoices,
} from "@/modules/onboarding/server/career-objectives-stage"

const CURRENCIES: CurrencyRecord[] = [
  { code: "CHF", name: "Swiss Franc", minorUnits: 2, countryCodes: ["CH", "LI"] },
  { code: "EUR", name: "Euro", minorUnits: 2, countryCodes: ["DE", "FR"] },
  { code: "XAF", name: "CFA Franc BEAC", minorUnits: 0, countryCodes: ["CM"] },
]

function place(countryCode: string) {
  return { placeId: `country:${countryCode}`, kind: "country" as const, name: countryCode, countryCode, regionCode: null, latitude: null, longitude: null }
}

const TARGET = {
  schemaVersion: 1,
  workArrangements: ["onsite", "remote"],
  includes: [
    { id: "a", place: place("FR"), radiusKm: null, priority: "acceptable", arrangements: ["onsite"] },
    { id: "b", place: place("CM"), radiusKm: null, priority: "primary", arrangements: ["onsite"] },
  ],
  excludes: [],
  remote: { eligibleCountries: ["CH", "DE"] },
  relocation: { stance: "unknown", countries: [] },
  workAuthorizations: [],
  unknownSponsorship: "review",
} as unknown as GeographicTargetContent

describe("toCurrencyChoices", () => {
  it("suggests the currencies of the target countries by priority, from the stored list", () => {
    expect(toCurrencyChoices({ ok: true, value: CURRENCIES }, TARGET)).toEqual({
      state: "available",
      options: [
        { code: "CHF", name: "Swiss Franc", flag: "CH" },
        { code: "EUR", name: "Euro", flag: "EU" },
        { code: "XAF", name: "CFA Franc BEAC", flag: "CM" },
      ],
      suggested: ["XAF", "EUR", "CHF"],
    })
  })

  it("suggests nothing without a target and reports an unavailable list", () => {
    expect(toCurrencyChoices({ ok: true, value: CURRENCIES }, null).suggested).toEqual([])
    expect(toCurrencyChoices({ ok: false, error: "currency_data_unavailable" }, TARGET)).toEqual({
      state: "unavailable",
      options: [],
      suggested: [],
    })
  })
})

describe("toCareerObjectivesSuggestions", () => {
  it("offers current titles first and confirmed skills, without duplicates", () => {
    const facts = {
      headline: null,
      summary: null,
      experiences: [
        { title: "UX Designer", organization: "Old Co", current: false, startMonth: "2019-01" },
        { title: "Lead Designer", organization: "Acme", current: true, startMonth: "2023-01" },
        { title: "ux designer", organization: "Older Co", current: false, startMonth: "2017-01" },
      ],
      education: [],
      skills: [{ name: "Figma" }, { name: "figma" }, { name: "Research" }],
      projects: [],
      languages: [],
      certifications: [],
      links: [],
    }
    expect(toCareerObjectivesSuggestions(facts as never)).toEqual({
      titles: ["Lead Designer", "UX Designer"],
      skills: ["Figma", "Research"],
      organizations: ["Acme"],
    })
    expect(toCareerObjectivesSuggestions(null)).toEqual({ titles: [], skills: [], organizations: [] })
  })
})

describe("flagCountryOf", () => {
  it("uses the union flag, the code prefix, then the first country", () => {
    expect(flagCountryOf({ code: "EUR", countryCodes: ["DE", "FR"] })).toBe("EU")
    expect(flagCountryOf({ code: "USD", countryCodes: ["EC", "US"] })).toBe("US")
    expect(flagCountryOf({ code: "XAF", countryCodes: ["CF", "CM"] })).toBe("CF")
    expect(flagCountryOf({ code: "XXX", countryCodes: [] })).toBeNull()
  })
})
