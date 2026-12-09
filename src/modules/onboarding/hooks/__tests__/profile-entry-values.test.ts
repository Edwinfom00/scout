import { describe, expect, it } from "vitest"
import { toProfileInput } from "@/modules/onboarding/hooks/profile-entry-values"
import { createProfessionalProfileSchema } from "@/modules/professional-profile/validators/profile"

const NOW = new Date("2026-12-09T12:00:00Z")

const RAW_INPUT = {
  headline: "",
  summary: "",
  experiences: [
    {
      id: "6f1c1f4e-2d4b-4c4a-9a51-6f0f3f4b8a10",
      title: "Software Engineer",
      organization: "Acme",
      location: "Douala, Cameroon",
      employmentType: "full_time",
      startMonth: "2025-11",
      endMonth: "",
      current: true,
      summary: "",
      origin: "manual",
    },
  ],
  education: [
    {
      id: "0b8f6c1d-5e2a-4f7b-8c3d-9a1e2b3c4d5e",
      institution: "IUT Douala",
      qualification: "Licence Technologique",
      fieldOfStudy: "",
      startYear: "2024",
      endYear: "2025",
      origin: "manual",
    },
  ],
  skills: [],
  projects: [],
  languages: [],
  certifications: [],
  links: [],
}

describe("profile form values", () => {
  const schema = createProfessionalProfileSchema(() => NOW)

  it("parses form input with a current job, four-digit years, and no field of study", () => {
    expect(schema.safeParse(RAW_INPUT).success).toBe(true)
  })

  it("rebuilds form input from confirmed facts that parse again without issues", () => {
    const facts = schema.parse(RAW_INPUT)
    const result = schema.safeParse(toProfileInput(facts))
    expect(result.success).toBe(true)
  })
})
