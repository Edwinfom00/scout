import { describe, expect, it } from "vitest"
import {
  classifyEmploymentType,
  classifySeniority,
  classifySponsorship,
  classifyWorkplace,
  extractLanguages,
  extractMinimumYears,
} from "@/modules/opportunity-index/server/normalization/classification"
import { parseLocationLabels, parseLocationPart } from "@/modules/opportunity-index/server/normalization/location"
import { cleanOrganizationName, organizationKey } from "@/modules/opportunity-index/server/normalization/organization"
import { normalizeCompensation, normalizeCurrency, normalizePayPeriod, parseSalarySummary } from "@/modules/opportunity-index/server/normalization/salary"
import { extractSections } from "@/modules/opportunity-index/server/normalization/sections"
import { detectSkills, splitSkills } from "@/modules/opportunity-index/server/normalization/skills"
import { htmlToText } from "@/modules/opportunity-index/server/normalization/text"
import { cleanTitle, normalizeTitle, titleKey, titleSimilarity } from "@/modules/opportunity-index/server/normalization/title"
import { canonicalizeUrl } from "@/modules/opportunity-index/server/normalization/url"

describe("URL canonicalization", () => {
  it("removes tracking parameters, fragments, www, and trailing slashes", () => {
    expect(canonicalizeUrl("http://www.Boards.Greenhouse.io/acme/jobs/123/?gh_src=x&utm_source=li&b=2&a=1#apply")).toBe(
      "https://boards.greenhouse.io/acme/jobs/123?a=1&b=2",
    )
  })

  it("rejects non-http protocols, credentials, and malformed input", () => {
    expect(canonicalizeUrl("javascript:alert(1)")).toBeNull()
    expect(canonicalizeUrl("https://user:secret@example.com/job")).toBeNull()
    expect(canonicalizeUrl("not a url")).toBeNull()
    expect(canonicalizeUrl(null)).toBeNull()
  })
})

describe("titles and organizations", () => {
  it("cleans gender markers, identifiers, and arrangement suffixes", () => {
    expect(cleanTitle("Senior Product Designer (m/f/d)")).toBe("Senior Product Designer")
    expect(cleanTitle("Backend Engineer - Req #48213")).toBe("Backend Engineer")
    expect(cleanTitle("Data Analyst (Remote)")).toBe("Data Analyst")
  })

  it("normalizes synonyms and builds level-free title keys", () => {
    expect(normalizeTitle("Sr. Front End Dev")).toBe("senior frontend developer")
    expect(titleKey("Senior Backend Engineer")).toBe(titleKey("Backend Engineer II"))
    expect(titleKey("Développeur Backend")).toBe("backend developer")
  })

  it("scores title similarity with generic words weighted down", () => {
    expect(titleSimilarity("Product Designer", "Senior Product Designer")).toBe(1)
    expect(titleSimilarity("Product Designer", "Software Engineer")).toBe(0)
    expect(titleSimilarity("Data Engineer", "Software Engineer")).toBeLessThan(0.5)
  })

  it("strips legal suffixes and careers descriptors from organizations", () => {
    expect(cleanOrganizationName("Acme Careers")).toBe("Acme")
    expect(organizationKey("Northwind GmbH")).toBe(organizationKey("northwind"))
    expect(organizationKey("The Ocean Company Ltd")).toBe("ocean")
    expect(organizationKey("Ocean")).not.toBe(organizationKey("Ocean Labs"))
  })
})

describe("salary normalization", () => {
  it("keeps structured salaries and their currency and period", () => {
    expect(normalizeCompensation({ minimum: 81000, maximum: 87000, currency: "USD", period: "1 YEAR", summary: null })).toEqual({
      minimum: 81000,
      maximum: 87000,
      currency: "USD",
      period: "year",
    })
  })

  it("parses summaries in several formats and currencies", () => {
    expect(parseSalarySummary("€65,000 – €80,000 per year")).toEqual({ minimum: 65000, maximum: 80000, currency: "EUR", period: "year" })
    expect(parseSalarySummary("£450 - £550 per day")).toEqual({ minimum: 450, maximum: 550, currency: "GBP", period: "day" })
    expect(parseSalarySummary("CHF 9.500 / Monat")).toEqual({ minimum: 9500, maximum: null, currency: "CHF", period: "month" })
    expect(parseSalarySummary("US$120k-150k")).toEqual({ minimum: 120000, maximum: 150000, currency: "USD", period: null })
    expect(parseSalarySummary("1 500 000 XAF par mois")).toEqual({ minimum: 1500000, maximum: null, currency: "XAF", period: "month" })
  })

  it("never invents a currency or a period", () => {
    expect(parseSalarySummary("$100k - $120k")).toBeNull()
    expect(normalizeCompensation({ minimum: 50000, maximum: null, currency: null, period: null, summary: null })).toBeNull()
    expect(normalizeCompensation({ minimum: 50000, maximum: null, currency: "EUR", period: null, summary: null })?.period).toBeNull()
    expect(normalizeCurrency("dollars")).toBeNull()
    expect(normalizePayPeriod("weird")).toBeNull()
  })

  it("orders inverted ranges", () => {
    expect(normalizeCompensation({ minimum: 90000, maximum: 70000, currency: "EUR", period: "year", summary: null })).toMatchObject({
      minimum: 70000,
      maximum: 90000,
    })
  })
})

describe("classification", () => {
  it.each([
    ["Full-time", "full_time"],
    ["Permanent", "full_time"],
    ["CDI", "full_time"],
    ["Part time", "part_time"],
    ["Contract", "contract"],
    ["Internship", "internship"],
    ["Alternance", "apprenticeship"],
    ["CDD", "temporary"],
  ])("maps employment %s to %s", (raw, expected) => {
    expect(classifyEmploymentType(raw)).toBe(expected)
  })

  it.each([
    ["Senior Software Engineer", "senior"],
    ["Sr. Data Analyst", "senior"],
    ["Staff Engineer", "lead"],
    ["Head of Design", "director"],
    ["VP Engineering", "executive"],
    ["Junior / Mid Backend Developer", "junior"],
    ["Product Designer", null],
  ])("classifies seniority of %s", (title, expected) => {
    expect(classifySeniority(title)).toBe(expected)
  })

  it.each([
    ["Remote", "remote"],
    ["Fully remote", "remote"],
    ["Hybrid (3 days in office)", "hybrid"],
    ["On-site", "onsite"],
    ["OnSite", "onsite"],
    ["This role is not remote", "onsite"],
    [null, "unspecified"],
  ])("classifies workplace %s", (raw, expected) => {
    expect(classifyWorkplace(raw)).toBe(expected)
  })

  it("reads sponsorship statements and leaves silence unknown", () => {
    expect(classifySponsorship("We are unable to provide visa sponsorship.")).toBe("not_offered")
    expect(classifySponsorship("Visa sponsorship is available for this role.")).toBe("offered")
    expect(classifySponsorship("Great benefits.")).toBe("unknown")
  })

  it("extracts required languages only from requirement statements", () => {
    expect(extractLanguages("Fluent in French and English\nOur office overlooks the German border")).toEqual(["English", "French"])
    expect(extractLanguages("We have offices in Spain")).toEqual([])
  })

  it("extracts a minimum years requirement", () => {
    expect(extractMinimumYears("You have 5+ years of experience in product design")).toBe(5)
    expect(extractMinimumYears("Experience: 3 years minimum")).toBe(3)
    expect(extractMinimumYears("A young team")).toBeNull()
  })
})

describe("locations", () => {
  it("splits multi-location labels and recognizes remote parts", () => {
    const parts = parseLocationLabels(["San Francisco, CA; New York, NY or Remote - US"])
    expect(parts).toHaveLength(3)
    expect(parts[0]).toMatchObject({ kind: "physical", location: { city: "San Francisco", region: "CA", countryText: "US" } })
    expect(parts[2]).toMatchObject({ kind: "remote", countryText: "US", worldwide: false })
  })

  it("marks worldwide remote and keeps unknown remote scope unknown", () => {
    expect(parseLocationPart("Remote - Worldwide")).toMatchObject({ kind: "remote", worldwide: true, countryText: null })
    expect(parseLocationPart("Remote")).toMatchObject({ kind: "remote", worldwide: false, countryText: null })
  })
})

describe("description sections and skills", () => {
  const text = htmlToText(
    "<h3>Requirements</h3><ul><li>3 years with TypeScript and React</li><li>PostgreSQL</li></ul><h3>Nice to have</h3><ul><li>Kubernetes</li></ul><h3>Benefits</h3><ul><li>Gym</li></ul>",
  )

  it("converts html to readable text with bullets", () => {
    expect(text).toContain("• 3 years with TypeScript and React")
  })

  it("splits requirements and preferred items and ignores other sections", () => {
    expect(extractSections(text)).toEqual({
      responsibilities: [],
      requirements: ["3 years with TypeScript and React", "PostgreSQL"],
      preferred: ["Kubernetes"],
    })
  })

  it("detects skills and keeps preferred ones separate", () => {
    const sections = extractSections(text)
    expect(splitSkills("Frontend Engineer", sections.requirements, sections.preferred, text)).toEqual({
      required: ["TypeScript", "React", "PostgreSQL"],
      preferred: ["Kubernetes"],
    })
  })

  it("requires context for ambiguous short skill names", () => {
    expect(detectSkills("Ready, set, go!")).toEqual([])
    expect(detectSkills("Experience with Go and gRPC")).toEqual(expect.arrayContaining(["Go", "gRPC"]))
  })
})
