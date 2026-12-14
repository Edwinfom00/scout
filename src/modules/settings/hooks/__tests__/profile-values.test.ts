import { describe, expect, it } from "vitest"
import type { ProfileFacts } from "@/modules/professional-profile/@types"
import { professionalProfileSchema } from "@/modules/professional-profile/validators/profile"
import {
  BLANK_ENTRIES,
  entryIssues,
  removeEntry,
  sectionIssues,
  toProfileValues,
  upsertEntry,
} from "@/modules/settings/hooks/profile-values"

const facts: ProfileFacts = {
  headline: "Engineer",
  summary: null,
  experiences: [
    {
      id: "8b3c8f3e-6f1a-4d55-9d5e-2a3f0b7c1d11",
      title: "Engineer",
      organization: "Now Co",
      location: null,
      employmentType: null,
      startMonth: "2022-01",
      endMonth: null,
      current: true,
      summary: null,
      origin: "manual",
    },
  ],
  education: [
    {
      id: "0f5e2c7a-1b2c-4d3e-8f9a-6b7c8d9e0f12",
      institution: "IUC",
      qualification: "BSc",
      fieldOfStudy: null,
      startYear: 2018,
      endYear: null,
      origin: "manual",
    },
  ],
  skills: [{ name: "TypeScript", origin: "manual" }],
  projects: [],
  languages: [{ name: "French", level: null, origin: "manual" }],
  certifications: [],
  links: [],
}

describe("toProfileValues", () => {
  it("round-trips confirmed facts through the profile schema", () => {
    const parsed = professionalProfileSchema.safeParse(toProfileValues(facts))
    expect(parsed.success).toBe(true)
    expect(parsed.data?.education[0]?.startYear).toBe(2018)
    expect(parsed.data?.experiences[0]?.location).toBeNull()
  })

  it("returns empty sections without a confirmed profile", () => {
    expect(toProfileValues(null)).toMatchObject({ headline: "", summary: "", experiences: [], skills: [] })
  })
})

describe("entry lists", () => {
  it("appends a new entry, replaces an edited one, and removes by index", () => {
    expect(upsertEntry(["a", "b"], "c", null)).toEqual(["a", "b", "c"])
    expect(upsertEntry(["a", "b"], "c", 1)).toEqual(["a", "c"])
    expect(removeEntry(["a", "b", "c"], 1)).toEqual(["a", "c"])
  })

  it("creates blank entries with fresh ids", () => {
    expect(BLANK_ENTRIES.experiences().id).not.toBe(BLANK_ENTRIES.experiences().id)
  })
})

describe("issues", () => {
  const issues = { "experiences.1.endMonth": "end_before_start", "experiences.10.title": "required", "skills.2.name": "duplicate_skill" }

  it("keeps only the issues of one entry, relative to it", () => {
    expect(entryIssues(issues, "experiences", 1)).toEqual([{ field: "endMonth", code: "end_before_start" }])
  })

  it("keeps the issues of one section", () => {
    expect(sectionIssues(issues, "skills")).toEqual([{ field: "skills.2.name", code: "duplicate_skill" }])
  })
})
