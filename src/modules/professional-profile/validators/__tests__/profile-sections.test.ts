import { describe, expect, it } from "vitest"
import { computeProfileContentHash, withProfileSections } from "@/modules/professional-profile/server/profile-content"
import {
  createProfessionalProfileSchema,
  toProfileIssues,
} from "@/modules/professional-profile/validators/profile"
import { linkKindOf, normalizeProfileUrl } from "@/modules/professional-profile/validators/profile-links"

const NOW = new Date("2026-12-08T12:00:00.000Z")
const schema = createProfessionalProfileSchema(() => NOW)

const ROLE = {
  id: "00000000-0000-4000-8000-0000000000a1",
  title: "Logistics coordinator",
  organization: "Acme Freight",
  location: "",
  employmentType: "",
  startMonth: "2021-03",
  endMonth: "",
  current: true,
  summary: "",
  origin: "manual",
}

const BASE = { headline: "", experiences: [ROLE], education: [], skills: [] }

const PROJECT = {
  id: "00000000-0000-4000-8000-0000000000b1",
  name: "Route planner",
  role: "",
  url: "github.com/jane/route-planner/",
  startMonth: "2023-01",
  endMonth: "",
  summary: "",
  skills: ["Python"],
  origin: "cv_import",
}

const CERTIFICATION = {
  id: "00000000-0000-4000-8000-0000000000c1",
  name: "APICS CPIM",
  issuer: "ASCM",
  issueMonth: "2022-05",
  expiryMonth: "2029-05",
  credentialUrl: "",
  origin: "manual",
}

function issuesOf(input: unknown) {
  const result = schema.safeParse(input)
  return result.success ? {} : toProfileIssues(result.error)
}

describe("optional profile sections", () => {
  it("accepts a profile without the new sections and fills them as empty", () => {
    const result = schema.parse(BASE)
    expect(result).toMatchObject({ summary: null, projects: [], languages: [], certifications: [], links: [] })
  })

  it("normalizes links, derives their kind on the server, and stores empty optional fields as null", () => {
    const result = schema.parse({
      ...BASE,
      summary: "  Operations lead.  ",
      projects: [PROJECT],
      languages: [{ name: "French", level: "native", origin: "manual" }, { name: "English", level: "", origin: "manual" }],
      certifications: [CERTIFICATION],
      links: [{ url: "www.linkedin.com/in/jane/", origin: "manual" }],
    })
    expect(result.summary).toBe("Operations lead.")
    expect(result.projects[0]).toMatchObject({ url: "https://github.com/jane/route-planner", role: null, endMonth: null })
    expect(result.languages[1].level).toBeNull()
    expect(result.links).toEqual([{ kind: "linkedin", url: "https://www.linkedin.com/in/jane", origin: "manual" }])
  })

  it("rejects client-supplied link kinds and unknown fields", () => {
    expect(schema.safeParse({ ...BASE, links: [{ url: "https://jane.dev", origin: "manual", kind: "github" }] }).success).toBe(
      false,
    )
  })

  it("reports stable codes for invalid URLs, dates, and duplicates", () => {
    expect(
      issuesOf({
        ...BASE,
        projects: [{ ...PROJECT, url: "not a url", startMonth: "2027-01" }, { ...PROJECT, id: "00000000-0000-4000-8000-0000000000b2" }],
        languages: [
          { name: "French", level: "", origin: "manual" },
          { name: "french", level: "basic", origin: "manual" },
        ],
        certifications: [{ ...CERTIFICATION, issueMonth: "2023-01", expiryMonth: "2022-01" }],
        links: [
          { url: "javascript:alert(1)", origin: "manual" },
          { url: "https://jane.dev", origin: "manual" },
          { url: "http://www.jane.dev/", origin: "manual" },
        ],
      }),
    ).toEqual({
      "projects.0.url": "invalid_url",
      "projects.0.startMonth": "date_in_future",
      "projects.1.name": "duplicate_entry",
      "languages.1.name": "duplicate_entry",
      "certifications.0.expiryMonth": "end_before_start",
      "links.0.url": "invalid_url",
      "links.2.url": "duplicate_entry",
    })
  })

  it("flags future project dates and expiry dates beyond the limit", () => {
    expect(
      issuesOf({
        ...BASE,
        projects: [{ ...PROJECT, url: "", startMonth: "2027-01" }],
        certifications: [{ ...CERTIFICATION, expiryMonth: "2090-01" }],
      }),
    ).toEqual({
      "projects.0.startMonth": "date_in_future",
      "certifications.0.expiryMonth": "date_too_late",
    })
  })

  it("enforces section limits", () => {
    const languages = Array.from({ length: 13 }, (_, index) => ({ name: `Language ${index}`, level: "", origin: "manual" }))
    expect(issuesOf({ ...BASE, languages })).toEqual({ languages: "too_many_entries" })
  })
})

describe("profile content hash", () => {
  it("is unchanged for profiles confirmed before the optional sections existed", () => {
    const stored = schema.parse(BASE)
    const legacy = { headline: stored.headline, experiences: stored.experiences, education: stored.education, skills: stored.skills }
    expect(computeProfileContentHash(withProfileSections(legacy))).toBe(computeProfileContentHash(stored))
    expect(computeProfileContentHash(schema.parse({ ...BASE, languages: [{ name: "French", level: "", origin: "manual" }] }))).not.toBe(
      computeProfileContentHash(stored),
    )
  })
})

describe("profile links", () => {
  it("accepts only http and https addresses with a host", () => {
    expect(normalizeProfileUrl("jane.dev")).toBe("https://jane.dev")
    expect(normalizeProfileUrl("ftp://jane.dev")).toBeNull()
    expect(normalizeProfileUrl("https://user:pass@jane.dev")).toBeNull()
    expect(normalizeProfileUrl("localhost")).toBeNull()
  })

  it("classifies hosts", () => {
    expect(linkKindOf("https://fr.linkedin.com/in/jane")).toBe("linkedin")
    expect(linkKindOf("https://gitlab.com/jane")).toBe("github")
    expect(linkKindOf("https://www.behance.net/jane")).toBe("portfolio")
    expect(linkKindOf("https://notlinkedin.com")).toBe("website")
  })
})
