import { describe, expect, it } from "vitest"
import {
  createProfessionalProfileSchema,
  toProfileIssues,
  type EducationInput,
  type ExperienceInput,
  type ProfessionalProfileInput,
} from "@/modules/professional-profile/validators/profile"

const NOW = new Date("2026-12-08T12:00:00.000Z")
const schema = createProfessionalProfileSchema(() => NOW)

function experience(overrides: Partial<ExperienceInput> = {}): ExperienceInput {
  return {
    id: "6f1c2d3e-4b5a-4c6d-8e7f-8091a2b3c4d5",
    title: "Logistics coordinator",
    organization: "Acme",
    location: "",
    employmentType: "",
    startMonth: "2021-03",
    endMonth: "2024-06",
    current: false,
    summary: "",
    origin: "manual",
    ...overrides,
  }
}

function education(overrides: Partial<EducationInput> = {}): EducationInput {
  return {
    id: "7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    institution: "University of Lyon",
    qualification: "MSc Supply Chain",
    fieldOfStudy: "",
    startYear: "2018",
    endYear: "2020",
    origin: "manual",
    ...overrides,
  }
}

function profile(overrides: Partial<ProfessionalProfileInput> = {}): ProfessionalProfileInput {
  return { headline: "", experiences: [experience()], education: [], skills: [], ...overrides }
}

function issuesOf(input: unknown) {
  const result = schema.safeParse(input)
  if (result.success) return {}
  return toProfileIssues(result.error)
}

describe("professional profile schema", () => {
  it("accepts a complete profile and turns empty optional fields into unknowns", () => {
    const result = schema.parse(
      profile({
        headline: "  Operations   lead ",
        skills: [{ name: " Excel ", origin: "manual" }],
        education: [education({ fieldOfStudy: "  " })],
      }),
    )

    expect(result.headline).toBe("Operations lead")
    expect(result.experiences[0]).toMatchObject({ location: null, employmentType: null, summary: null })
    expect(result.education[0]).toMatchObject({ fieldOfStudy: null, startYear: 2018, endYear: 2020 })
    expect(result.skills).toEqual([{ name: "Excel", origin: "manual" }])
  })

  it("requires at least one role or one education entry", () => {
    expect(issuesOf(profile({ experiences: [] }))).toEqual({ experiences: "history_required" })
    expect(schema.safeParse(profile({ experiences: [], education: [education()] })).success).toBe(true)
  })

  it("requires a title, an organization, and a valid start month", () => {
    expect(issuesOf(profile({ experiences: [experience({ title: " ", organization: "", startMonth: "2021-13" })] }))).toEqual({
      "experiences.0.title": "required",
      "experiences.0.organization": "required",
      "experiences.0.startMonth": "invalid_month",
    })
  })

  it("blocks an end before the start", () => {
    expect(issuesOf(profile({ experiences: [experience({ endMonth: "2020-01" })] }))).toEqual({
      "experiences.0.endMonth": "end_before_start",
    })
  })

  it("blocks dates in the future", () => {
    expect(issuesOf(profile({ experiences: [experience({ startMonth: "2027-01", endMonth: "" , current: true })] }))).toEqual({
      "experiences.0.startMonth": "date_in_future",
    })
    expect(issuesOf(profile({ experiences: [experience({ endMonth: "2027-02" })] }))).toEqual({
      "experiences.0.endMonth": "date_in_future",
    })
  })

  it("accepts the current month", () => {
    expect(schema.safeParse(profile({ experiences: [experience({ startMonth: "2026-12", endMonth: "2026-12" })] })).success).toBe(true)
  })

  it("requires an end month unless the role is current, and drops it when current", () => {
    expect(issuesOf(profile({ experiences: [experience({ endMonth: "" })] }))).toEqual({
      "experiences.0.endMonth": "end_required",
    })
    const current = schema.parse(profile({ experiences: [experience({ current: true, endMonth: "2025-01" })] }))
    expect(current.experiences[0]).toMatchObject({ current: true, endMonth: null })
  })

  it("blocks the same role entered twice, ignoring case and accents", () => {
    const duplicate = experience({ id: "8b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e", title: "LOGISTICS COORDINATOR", organization: "Acmé" })
    expect(issuesOf(profile({ experiences: [experience(), duplicate] }))).toEqual({
      "experiences.1.title": "duplicate_entry",
    })
  })

  it("blocks duplicate skills, ignoring case and accents", () => {
    expect(
      issuesOf(
        profile({
          skills: [
            { name: "Négociation", origin: "manual" },
            { name: "negociation", origin: "manual" },
          ],
        }),
      ),
    ).toEqual({ "skills.1.name": "duplicate_skill" })
  })

  it("checks education years", () => {
    expect(issuesOf(profile({ education: [education({ startYear: "2020", endYear: "2018" })] }))).toEqual({
      "education.0.endYear": "end_before_start",
    })
    expect(issuesOf(profile({ education: [education({ startYear: "1890", endYear: "" })] }))).toEqual({
      "education.0.startYear": "date_too_early",
    })
    expect(issuesOf(profile({ education: [education({ startYear: "2025", endYear: "2040" })] }))).toEqual({
      "education.0.endYear": "date_too_late",
    })
    expect(schema.safeParse(profile({ education: [education({ startYear: "2025", endYear: "2028" })] })).success).toBe(true)
    expect(issuesOf(profile({ education: [education({ startYear: "20x0" })] }))).toEqual({
      "education.0.startYear": "invalid_year",
    })
  })

  it("rejects unknown employment types, unknown origins, and extra fields", () => {
    expect(issuesOf(profile({ experiences: [experience({ employmentType: "slavery" as never })] }))).toEqual({
      "experiences.0.employmentType": "unknown_employment_type",
    })
    expect(schema.safeParse(profile({ experiences: [experience({ origin: "imported" as never })] })).success).toBe(false)
    expect(schema.safeParse({ ...profile(), userId: "someone-else" }).success).toBe(false)
    expect(schema.safeParse(profile({ experiences: [{ ...experience(), verified: true } as never] })).success).toBe(false)
  })

  it("limits the number of entries", () => {
    const skills = Array.from({ length: 51 }, (_, index) => ({ name: `Skill ${index}`, origin: "manual" as const }))
    expect(issuesOf(profile({ skills }))).toEqual({ skills: "too_many_entries" })
  })

  it("limits text length", () => {
    expect(issuesOf(profile({ experiences: [experience({ summary: "x".repeat(1001) })] }))).toEqual({
      "experiences.0.summary": "text_too_long",
    })
  })
})
