import { describe, expect, it } from "vitest"
import {
  createCvSource,
  groundCvCertifications,
  groundCvEducation,
  groundCvExperiences,
  groundCvLanguages,
  groundCvProfile,
  groundCvProjects,
  groundCvSkills,
  levelStatedNear,
} from "@/modules/professional-profile/server/cv-grounding"

const NOW = new Date("2026-12-08T12:00:00.000Z")

const CV = [
  "Senior Logistics Coordinator",
  "Profile",
  "Logistics coordinator with eight years of experience in freight operations and carrier management.",
  "Experience",
  "Logistics Coordinator - Acme Freight, Lyon",
  "March 2021 - June 2024",
  "- Managed 12 carriers and cut late deliveries by 30%.",
  "Education",
  "MSc Supply Chain, University of Lyon, 2018 - 2020",
  "Skills: SAP, Excel, Negotiation",
  "Languages: French (native), English C1, Spanish",
  "Projects",
  "Route planner [link-1] - Python, OR-Tools, 2023",
  "Certifications",
  "APICS CPIM - ASCM, issued 05/2022, valid until 05/2029",
].join("\n")

const source = createCvSource(CV, new Map([["[link-1]", "https://github.com/jane/route-planner"]]), NOW)

const experience = {
  title: "Logistics Coordinator",
  organization: "Acme Freight",
  location: "Lyon",
  employmentType: null,
  startMonth: "2021-03",
  endMonth: "2024-06",
  current: false,
  summary: "- Managed 12 carriers and cut late deliveries by 30%.",
}

describe("CV grounding", () => {
  it("keeps the headline and summary only when they come from the CV", () => {
    expect(
      groundCvProfile(source, {
        headline: "Senior Logistics Coordinator",
        summary: "Logistics coordinator with eight years of experience in freight operations and carrier management.",
      }),
    ).toEqual({
      headline: "Senior Logistics Coordinator",
      summary: "Logistics coordinator with eight years of experience in freight operations and carrier management.",
    })
    expect(
      groundCvProfile(source, {
        headline: "Head of Global Supply",
        summary: "Visionary executive who transformed worldwide procurement strategy at scale.",
      }),
    ).toEqual({ headline: "", summary: "" })
  })

  it("drops invented roles, invented figures, and duplicates", () => {
    const items = groundCvExperiences(source, {
      experiences: [
        experience,
        experience,
        { ...experience, title: "Chief Operating Officer", organization: "Globex" },
        { ...experience, summary: "- Managed 40 carriers." },
      ],
    })
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ title: "Logistics Coordinator", startMonth: "2021-03", endMonth: "2024-06" })
    expect(items[0]).not.toHaveProperty("unknownFields")
  })

  it("keeps grounded education and skills only", () => {
    expect(
      groundCvEducation(source, {
        education: [
          {
            qualification: "MSc Supply Chain",
            institution: "University of Lyon",
            fieldOfStudy: null,
            startYear: 2018,
            endYear: 2020,
          },
          { qualification: "PhD Physics", institution: "MIT", fieldOfStudy: null, startYear: null, endYear: 2015 },
        ],
      }),
    ).toEqual([
      { qualification: "MSc Supply Chain", institution: "University of Lyon", fieldOfStudy: "", startYear: "2018", endYear: "2020" },
    ])
    expect(groundCvSkills(source, { skills: ["SAP", "excel", "Kubernetes", "SAP", "x".repeat(61)] })).toEqual([
      "SAP",
      "excel",
    ])
  })

  it("resolves project links only through placeholders and grounds project skills", () => {
    const [project] = groundCvProjects(source, {
      projects: [
        {
          name: "Route planner",
          role: null,
          url: "[link-1]",
          startMonth: null,
          endMonth: null,
          summary: null,
          skills: ["Python", "OR-Tools", "Rust"],
        },
      ],
    })
    expect(project).toMatchObject({ name: "Route planner", url: "https://github.com/jane/route-planner" })
    expect(project.skills).toEqual(["Python", "OR-Tools"])
  })

  it("keeps a language level only when it is written next to that language", () => {
    expect(
      groundCvLanguages(source, {
        languages: [
          { name: "French", level: "native" },
          { name: "English", level: "professional" },
          { name: "Spanish", level: "fluent" },
          { name: "German", level: "basic" },
        ],
      }),
    ).toEqual([
      { name: "French", level: "native" },
      { name: "English", level: "professional" },
      { name: "Spanish", level: "" },
    ])
    expect(levelStatedNear(CV, "French", "professional")).toBe(false)
  })

  it("accepts a future expiry month but not a future issue month", () => {
    const [certification] = groundCvCertifications(source, {
      certifications: [
        { name: "APICS CPIM", issuer: "ASCM", issueMonth: "2022-05", expiryMonth: "2029-05", credentialUrl: null },
      ],
    })
    expect(certification).toEqual({
      name: "APICS CPIM",
      issuer: "ASCM",
      issueMonth: "2022-05",
      expiryMonth: "2029-05",
      credentialUrl: "",
    })
    const [future] = groundCvCertifications(source, {
      certifications: [
        { name: "APICS CPIM", issuer: null, issueMonth: "2029-05", expiryMonth: "2022-05", credentialUrl: "[link-1]" },
      ],
    })
    expect(future.issueMonth).toBe("")
    expect(future.credentialUrl).toBe("https://github.com/jane/route-planner")
  })
})
