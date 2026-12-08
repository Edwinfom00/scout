import { describe, expect, it } from "vitest"
import {
  applyCvImport,
  buildCvReview,
  defaultCvSelection,
} from "@/modules/onboarding/hooks/cv-import-merge"
import { toProfileInput } from "@/modules/onboarding/hooks/profile-entry-values"
import type { CvImportProposal } from "@/modules/professional-profile/@types"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

const PROPOSAL: CvImportProposal = {
  headline: "Senior Logistics Coordinator",
  summary: "Coordinator with eight years in freight.",
  experiences: [
    {
      title: "Logistics Coordinator",
      organization: "Acme Freight",
      location: "Lyon",
      employmentType: "",
      startMonth: "2021-03",
      endMonth: "2024-06",
      current: false,
      summary: "",
    },
    {
      title: "Dispatcher",
      organization: "Globex",
      location: "",
      employmentType: "",
      startMonth: "",
      endMonth: "",
      current: false,
      summary: "",
    },
  ],
  education: [],
  skills: ["SAP", "Excel"],
  projects: [],
  languages: [{ name: "French", level: "native" }],
  certifications: [],
  links: [{ kind: "linkedin", url: "https://www.linkedin.com/in/jane" }],
}

function existingProfile() {
  const values = toProfileInput(null)
  values.headline = "Operations lead"
  values.skills = [{ name: "excel", origin: "manual" }]
  values.experiences = [
    {
      id: "00000000-0000-4000-8000-0000000000a1",
      title: "Logistics coordinator",
      organization: "ACME Freight",
      location: "",
      employmentType: "",
      startMonth: "2021-03",
      endMonth: "",
      current: true,
      summary: "",
      origin: "manual",
    },
  ]
  return values
}

describe("CV import review", () => {
  it("marks duplicates, replacements, and missing dates, and selects only new items", () => {
    const items = buildCvReview(PROPOSAL, existingProfile())
    const byKey = Object.fromEntries(items.map((item) => [item.key, item]))
    expect(byKey["profile:headline"].status).toBe("replaces")
    expect(byKey["profile:summary"].status).toBe("new")
    expect(byKey["experiences:0"].status).toBe("duplicate")
    expect(byKey["experiences:1"]).toMatchObject({ status: "new", missing: ["startMonth", "endMonth"] })
    expect(byKey["skills:0"].status).toBe("new")
    expect(byKey["skills:1"].status).toBe("duplicate")
    expect([...defaultCvSelection(items)].sort()).toEqual(
      ["experiences:1", "languages:0", "links:0", "profile:summary", "skills:0"].sort(),
    )
  })

  it("marks items beyond a section's limit", () => {
    const values = toProfileInput(null)
    values.links = Array.from({ length: PROFILE_LIMITS.links }, (_, index) => ({
      url: `https://site-${index}.dev`,
      origin: "manual" as const,
    }))
    const [link] = buildCvReview(PROPOSAL, values).filter((item) => item.section === "links")
    expect(link.status).toBe("over_limit")
  })

  it("applies only selected, selectable items with the CV origin and new ids", () => {
    const values = existingProfile()
    const items = buildCvReview(PROPOSAL, values)
    const selected = new Set([...defaultCvSelection(items), "profile:headline", "experiences:0"])
    let id = 0
    const { values: next, added } = applyCvImport(values, PROPOSAL, items, selected, () => `id-${++id}`)
    expect(next.headline).toBe("Senior Logistics Coordinator")
    expect(next.experiences).toHaveLength(2)
    expect(next.experiences[1]).toMatchObject({ id: "id-1", title: "Dispatcher", origin: "cv_import" })
    expect(next.skills.map((skill) => skill.name)).toEqual(["excel", "SAP"])
    expect(next.languages).toEqual([{ name: "French", level: "native", origin: "cv_import" }])
    expect(next.links).toEqual([{ url: "https://www.linkedin.com/in/jane", origin: "cv_import" }])
    expect(added).toBe(6)
    expect(values.experiences).toHaveLength(1)
  })
})
