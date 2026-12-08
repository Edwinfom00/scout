import { describe, expect, it } from "vitest"
import type { ProfileModel } from "@/modules/professional-profile/@types"
import { createAssistRequestLimiter } from "@/modules/professional-profile/server/assist-request-limiter"
import {
  cleanSkillSuggestions,
  createEntryProposalService,
  groundEducationProposal,
  groundExperienceProposal,
} from "@/modules/professional-profile/server/entry-proposal"
import type { ModelEducation, ModelExperience } from "@/modules/professional-profile/validators/entry-proposal"

const NOW = new Date("2026-12-08T12:00:00.000Z")

const ROLE =
  "From March 2021 to June 2024 I was a logistics coordinator at Acme Freight in Lyon. I managed 12 carriers and cut late deliveries by 30%."

const SCHOOL = "I did an MSc Supply Chain Management at the University of Lyon from 2018 to 2020."

function experience(overrides: Partial<ModelExperience> = {}): ModelExperience {
  return {
    title: "Logistics coordinator",
    organization: "Acme Freight",
    location: "Lyon",
    employmentType: null,
    startMonth: "2021-03",
    endMonth: "2024-06",
    current: false,
    summary: "Managed 12 carriers and cut late deliveries by 30%.",
    ...overrides,
  }
}

function education(overrides: Partial<ModelEducation> = {}): ModelEducation {
  return {
    qualification: "MSc Supply Chain Management",
    institution: "University of Lyon",
    fieldOfStudy: null,
    startYear: 2018,
    endYear: 2020,
    ...overrides,
  }
}

function model(overrides: Partial<ProfileModel> = {}): ProfileModel {
  return {
    extractExperience: async () => experience(),
    extractEducation: async () => education(),
    suggestSkills: async () => ({ skills: ["Route planning", "Excel"] }),
    ...overrides,
  }
}

describe("groundExperienceProposal", () => {
  it("keeps facts that are stated in the description", () => {
    expect(groundExperienceProposal(ROLE, experience(), NOW)).toEqual({
      title: "Logistics coordinator",
      organization: "Acme Freight",
      location: "Lyon",
      employmentType: "",
      startMonth: "2021-03",
      endMonth: "2024-06",
      current: false,
      summary: "Managed 12 carriers and cut late deliveries by 30%.",
      unknownFields: ["employmentType"],
    })
  })

  it("drops an organization, title, or location that the description does not state", () => {
    const proposal = groundExperienceProposal(ROLE, experience({ organization: "Acme Freight International", location: "Paris" }), NOW)
    expect(proposal).toMatchObject({ organization: "", location: "", title: "Logistics coordinator" })
    expect(proposal?.unknownFields).toEqual(expect.arrayContaining(["organization", "location"]))
  })

  it("does not match a value inside a longer word", () => {
    expect(
      groundExperienceProposal("I was a cook at Acmes Diner from 2020 for years", experience({ organization: "Acme", title: "Cook" }), NOW),
    ).toMatchObject({ organization: "", title: "Cook" })
  })

  it("drops months whose year is not stated, malformed, or in the future", () => {
    expect(groundExperienceProposal(ROLE, experience({ startMonth: "2019-03" }), NOW)?.startMonth).toBe("")
    expect(groundExperienceProposal(ROLE, experience({ startMonth: "March 2021" }), NOW)?.startMonth).toBe("")
    expect(groundExperienceProposal(`${ROLE} Until 2027.`, experience({ endMonth: "2027-01" }), NOW)?.endMonth).toBe("")
  })

  it("drops an end month before the start month", () => {
    expect(groundExperienceProposal(ROLE, experience({ startMonth: "2024-06", endMonth: "2021-03" }), NOW)).toMatchObject({
      startMonth: "2024-06",
      endMonth: "",
    })
  })

  it("clears the end month of a current role without reporting it as unknown", () => {
    const proposal = groundExperienceProposal(ROLE, experience({ current: true }), NOW)
    expect(proposal).toMatchObject({ current: true, endMonth: "" })
    expect(proposal?.unknownFields).not.toContain("endMonth")
  })

  it("trims an over-long summary to the whole bullets that fit", () => {
    const bullet = `• ${"Coordinated carriers and delivery schedules across the region".padEnd(118, ".")}`
    const summary = Array.from({ length: 18 }, () => bullet).join("\n")
    const grounded = groundExperienceProposal(ROLE, experience({ summary }), NOW)?.summary ?? ""
    expect(grounded.length).toBeLessThanOrEqual(2000)
    expect(grounded.split("\n")).toEqual(Array.from({ length: 16 }, () => bullet))
  })

  it("drops a summary that adds a figure the description does not contain", () => {
    expect(groundExperienceProposal(ROLE, experience({ summary: "Managed 40 carriers." }), NOW)?.summary).toBe("")
  })

  it("returns nothing when neither a title nor an organization is stated", () => {
    expect(groundExperienceProposal(ROLE, experience({ title: "Chief executive", organization: null }), NOW)).toBeNull()
  })
})

describe("groundEducationProposal", () => {
  it("keeps stated facts and reports the rest as unknown", () => {
    expect(groundEducationProposal(SCHOOL, education(), NOW)).toEqual({
      qualification: "MSc Supply Chain Management",
      institution: "University of Lyon",
      fieldOfStudy: "",
      startYear: "2018",
      endYear: "2020",
      unknownFields: ["fieldOfStudy"],
    })
  })

  it("drops unstated institutions and years", () => {
    expect(groundEducationProposal(SCHOOL, education({ institution: "Sorbonne", startYear: 2017 }), NOW)).toMatchObject({
      institution: "",
      startYear: "",
    })
  })

  it("drops an end year before the start year or out of range", () => {
    expect(groundEducationProposal("MSc at Lyon, 2020 to 2018", education({ qualification: "MSc", startYear: 2020, endYear: 2018, institution: null }), NOW)).toMatchObject({
      startYear: "2020",
      endYear: "",
    })
    expect(groundEducationProposal("MSc at Lyon until 2040", education({ qualification: "MSc", startYear: null, endYear: 2040, institution: null }), NOW)?.endYear).toBe("")
  })

  it("returns nothing without a qualification or an institution", () => {
    expect(groundEducationProposal(SCHOOL, education({ qualification: null, institution: null }), NOW)).toBeNull()
  })
})

describe("cleanSkillSuggestions", () => {
  it("trims, deduplicates ignoring case and accents, skips excluded skills, and caps the count", () => {
    const names = [" Excel ", "excel", "Négociation", "Negociation", "", "x".repeat(61), ...Array.from({ length: 12 }, (_, index) => `Skill ${index}`)]
    expect(cleanSkillSuggestions(names, ["négociation"])).toEqual([
      "Excel",
      "Skill 0",
      "Skill 1",
      "Skill 2",
      "Skill 3",
      "Skill 4",
      "Skill 5",
      "Skill 6",
    ])
  })
})

describe("entry proposal service", () => {
  it("rejects invalid requests without calling the model", async () => {
    let calls = 0
    const count = async () => {
      calls += 1
      return experience()
    }
    const service = createEntryProposalService({ model: model({ extractExperience: count }), clock: () => NOW })
    expect(await service.proposeEntry({ kind: "experience", description: "Too short" })).toEqual({ ok: false, error: "invalid_input" })
    expect(await service.proposeEntry({ kind: "project", description: ROLE })).toEqual({ ok: false, error: "invalid_input" })
    expect(await service.proposeEntry({ kind: "experience", description: ROLE, extra: true })).toEqual({ ok: false, error: "invalid_input" })
    expect(calls).toBe(0)
  })

  it("routes each kind to its extractor and grounds the result", async () => {
    const service = createEntryProposalService({ model: model(), clock: () => NOW })
    expect(await service.proposeEntry({ kind: "experience", description: ROLE })).toMatchObject({
      ok: true,
      value: { kind: "experience", entry: { organization: "Acme Freight" } },
    })
    expect(await service.proposeEntry({ kind: "education", description: SCHOOL })).toMatchObject({
      ok: true,
      value: { kind: "education", entry: { institution: "University of Lyon" } },
    })
  })

  it("reports the assist as unavailable when the provider fails", async () => {
    const failures: unknown[] = []
    const service = createEntryProposalService({
      model: model({
        extractEducation: async () => {
          throw new Error("timeout")
        },
      }),
      onFailure: (error) => failures.push(error),
    })
    expect(await service.proposeEntry({ kind: "education", description: SCHOOL })).toEqual({ ok: false, error: "assist_unavailable" })
    expect(failures).toHaveLength(1)
  })

  it("treats malformed model output as nothing found", async () => {
    const service = createEntryProposalService({ model: model({ extractExperience: async () => ({ title: 42 }) }), clock: () => NOW })
    expect(await service.proposeEntry({ kind: "experience", description: ROLE })).toEqual({ ok: false, error: "nothing_found" })
  })

  it("suggests skills from a query or from role titles, without excluded skills", async () => {
    const requests: unknown[] = []
    const service = createEntryProposalService({
      model: model({
        suggestSkills: async (request) => {
          requests.push(request)
          return { skills: ["Route planning", "Excel"] }
        },
      }),
    })
    expect(await service.suggestSkills({ query: "", roles: ["Logistics coordinator", " "], exclude: ["Excel"] })).toEqual({
      ok: true,
      value: ["Route planning"],
    })
    expect(requests).toEqual([{ query: "", roles: ["Logistics coordinator"], exclude: ["Excel"] }])
  })

  it("rejects a skill request with neither a query nor a role", async () => {
    const service = createEntryProposalService({ model: model() })
    expect(await service.suggestSkills({ query: " ", roles: [], exclude: [] })).toEqual({ ok: false, error: "invalid_input" })
  })
})

describe("assist request limiter", () => {
  it("allows a fixed number of requests per user per hour", () => {
    let now = 0
    const tryAcquire = createAssistRequestLimiter(2, () => now)

    expect([tryAcquire("a"), tryAcquire("a"), tryAcquire("a")]).toEqual([true, true, false])
    expect(tryAcquire("b")).toBe(true)
    now = 60 * 60 * 1000
    expect(tryAcquire("a")).toBe(true)
  })
})
