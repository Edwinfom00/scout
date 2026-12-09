import { describe, expect, it } from "vitest"
import type { ResumeContent } from "@/modules/resume/@types"
import {
  resumeEditCatalogOf,
  resumeEditFormValuesOf,
  resumeEditInputOf,
  resumeEditIssuesOf,
  resumeTemplateEditOf,
} from "@/modules/onboarding/hooks/resume-edit-values"
import { resumeEditFormSchema } from "@/modules/onboarding/validators/resume-edit-form"
import { resumeEditSchema } from "@/modules/resume/validators/resume"

const BASE = { id: "00000000-0000-4000-8000-0000000000b1", contentHash: "a".repeat(64) }

const experience = (id: string, bullets: string[]) => ({
  ref: `experience:${id}`,
  title: `Engineer ${id}`,
  organization: `Org ${id}`,
  location: null,
  employmentType: null,
  startMonth: "2020-01",
  endMonth: null,
  current: true,
  description: { text: `Built ${id}.`, ref: `experience:${id}`, origin: "fact" as const },
  bullets: bullets.map((text) => ({ text, ref: `experience:${id}`, origin: "fact" as const })),
})

const FACTS: ResumeContent = {
  kind: "master",
  language: "en",
  template: { key: "classic", version: 2 },
  holderName: "Ada",
  headline: { text: "Backend engineer", ref: "headline", origin: "fact" },
  summary: { text: "Focused on APIs.", ref: "summary", origin: "fact" },
  experiences: [experience("a", ["First."]), experience("b", ["Second.", "Third."])],
  education: [],
  projects: [],
  certifications: [],
  skills: [
    { ref: "skill:kafka", name: "Kafka" },
    { ref: "skill:go", name: "Go" },
  ],
  languages: [],
  links: [],
}

const CURRENT: ResumeContent = {
  ...FACTS,
  summary: null,
  experiences: [experience("b", ["Second.", "Third."])],
  skills: [{ ref: "skill:go", name: "Go" }],
}

describe("resumeEditFormValuesOf", () => {
  it("lists included items first, in resume order, then every excluded fact", () => {
    const values = resumeEditFormValuesOf(CURRENT, FACTS)

    expect(values.experiences.map((item) => [item.ref, item.included])).toEqual([
      ["experience:b", true],
      ["experience:a", false],
    ])
    expect(values.skills).toEqual([
      { ref: "skill:go", included: true },
      { ref: "skill:kafka", included: false },
    ])
    expect(values.summary).toEqual({ included: false, text: "Focused on APIs." })
    expect(resumeEditFormSchema.safeParse(values).success).toBe(true)
  })

  it("offers labels for excluded items", () => {
    expect(resumeEditCatalogOf(CURRENT, FACTS).experiences.get("experience:a")?.title).toBe("Engineer a")
  })
})

describe("resumeEditInputOf", () => {
  it("keeps only included items, trims text, and drops empty bullets", () => {
    const values = resumeEditFormValuesOf(CURRENT, FACTS)
    values.experiences[0].bullets = [{ text: "  Second.  " }, { text: "   " }]
    values.experiences[1].included = true
    values.headline.text = " Backend engineer "

    const input = resumeEditInputOf(BASE, values)

    expect(input).toMatchObject({
      baseVersionId: BASE.id,
      headline: "Backend engineer",
      summary: null,
      skills: ["skill:go"],
      experiences: [
        { ref: "experience:b", description: "Built b.", bullets: ["Second."] },
        { ref: "experience:a", description: "Built a.", bullets: ["First."] },
      ],
    })
    expect(resumeEditSchema.safeParse(input).success).toBe(true)
  })

  it("changes only the template for a design switch", () => {
    const input = resumeTemplateEditOf({ ...BASE, content: CURRENT }, "modern")
    expect(input.templateKey).toBe("modern")
    expect(input.experiences.map((item) => item.ref)).toEqual(["experience:b"])
    expect(input.skills).toEqual(["skill:go"])
  })
})

describe("resumeEditIssuesOf", () => {
  it("maps server issue paths back to form fields, skipping excluded items and empty bullets", () => {
    const values = resumeEditFormValuesOf(FACTS, FACTS)
    values.experiences[0].included = false
    values.experiences[1].bullets = [{ text: "" }, { text: "Led 12 people." }]

    expect(
      resumeEditIssuesOf(
        {
          headline: "inflated_claim",
          "experiences.0.bullets.0": "unsupported_number",
          "experiences.0.description": "too_long",
          "skills.1": "duplicate",
          template: "unknown_fact",
        },
        values,
      ),
    ).toEqual([
      { path: "headline.text", reason: "inflated_claim" },
      { path: "experiences.1.bullets.1.text", reason: "unsupported_number" },
      { path: "experiences.1.description", reason: "too_long" },
      { path: "skills.1", reason: "duplicate" },
    ])
  })
})

describe("resumeEditFormSchema", () => {
  it("requires text for an included headline and limits bullets", () => {
    const values = resumeEditFormValuesOf(FACTS, FACTS)
    expect(resumeEditFormSchema.safeParse({ ...values, headline: { included: true, text: " " } }).success).toBe(false)
    expect(resumeEditFormSchema.safeParse({ ...values, headline: { included: false, text: "" } }).success).toBe(true)
    values.experiences[0].bullets = Array.from({ length: 7 }, () => ({ text: "x" }))
    expect(resumeEditFormSchema.safeParse(values).success).toBe(false)
  })
})
