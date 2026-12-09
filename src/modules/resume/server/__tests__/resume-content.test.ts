import { describe, expect, it } from "vitest"
import type { ResumeContent } from "@/modules/resume/@types"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"
import {
  composeResumeContent,
  computeGenerationFingerprint,
  computeResumeContentHash,
  splitSummary,
} from "@/modules/resume/server/resume-content"
import { applyResumeEdit } from "@/modules/resume/server/resume-edit"
import { verifyResumeContent } from "@/modules/resume/server/resume-verification"
import { applyWordingProposal, wordingRequestOf } from "@/modules/resume/server/resume-wording"
import { PROFILE, PROFILE_FACTS } from "@/modules/resume/server/__tests__/fixtures"

const REQUEST = { templateKey: "classic", language: "en", assistance: "none" } as const

function compose(): ResumeContent {
  return composeResumeContent({ kind: "master", profile: PROFILE, request: REQUEST, holderName: "Ada Lovelace" })
}

describe("composeResumeContent", () => {
  it("renders only confirmed facts, each linked to its fact", () => {
    const content = compose()
    expect(content.experiences.map((item) => item.ref)).toEqual(["experience:exp-1", "experience:exp-2"])
    expect(content.experiences[0].description).toEqual({
      text: "Built the order pipeline services.",
      ref: "experience:exp-1",
      origin: "fact",
    })
    expect(content.experiences[0].bullets.map((bullet) => bullet.text)).toEqual([
      "Migrated the order pipeline to Kafka.",
      "Cut processing time by 40%.",
    ])
    expect(content.skills.map((skill) => skill.ref)).toEqual(["skill:kafka", "skill:typescript", "skill:kubernetes"])
    expect(content.template).toEqual({ key: "classic", version: 2 })
    expect(verifyResumeContent(content, PROFILE_FACTS)).toEqual({})
  })

  it("keeps at most the bullet limit so a long experience still verifies", () => {
    const summary = ["Led the platform team.", ...Array.from({ length: 8 }, (_, index) => `- Shipped release ${index + 1}.`)].join("\n")
    const facts = {
      ...PROFILE_FACTS,
      experiences: PROFILE_FACTS.experiences.map((fact, index) => (index === 0 ? { ...fact, summary } : fact)),
    }
    const content = composeResumeContent({
      kind: "master",
      profile: { ...PROFILE, facts },
      request: REQUEST,
      holderName: "Ada Lovelace",
    })
    expect(content.experiences[0].bullets.map((bullet) => bullet.text)).toEqual(
      Array.from({ length: RESUME_LIMITS.bullets }, (_, index) => `Shipped release ${index + 1}.`),
    )
    expect(verifyResumeContent(content, facts)).toEqual({})
  })

  it("splits bullet lines from prose", () => {
    expect(splitSummary("Intro line.\n- First\n* Second\n1. Third")).toEqual({
      description: "Intro line.",
      bullets: ["First", "Second", "Third"],
    })
    expect(splitSummary(null)).toEqual({ description: null, bullets: [] })
  })

  it("hashes canonically regardless of key order", () => {
    const content = compose()
    const reordered = Object.fromEntries(Object.entries(content).reverse()) as ResumeContent
    expect(computeResumeContentHash(reordered)).toBe(computeResumeContentHash(content))
  })

  it("fingerprints every input that changes the generated resume", () => {
    const base = { kind: "master", profileContentHash: PROFILE.contentHash, request: REQUEST, holderName: "Ada", modelKey: "m1" } as const
    const fingerprint = computeGenerationFingerprint(base)
    expect(computeGenerationFingerprint({ ...base, modelKey: "m2" })).toBe(fingerprint)
    expect(computeGenerationFingerprint({ ...base, request: { ...REQUEST, language: "fr" } })).not.toBe(fingerprint)
    expect(computeGenerationFingerprint({ ...base, request: { ...REQUEST, templateKey: "modern" } })).not.toBe(fingerprint)
    expect(computeGenerationFingerprint({ ...base, profileContentHash: "c".repeat(64) })).not.toBe(fingerprint)
    expect(
      computeGenerationFingerprint({ ...base, request: { ...REQUEST, assistance: "ai" }, modelKey: "m2" }),
    ).not.toBe(computeGenerationFingerprint({ ...base, request: { ...REQUEST, assistance: "ai" } }))
  })
})

describe("verifyResumeContent", () => {
  it("rejects altered structural facts and unknown references", () => {
    const content = compose()
    const tampered: ResumeContent = {
      ...content,
      experiences: [{ ...content.experiences[0], title: "Head of Engineering" }, content.experiences[1]],
      skills: [...content.skills, { ref: "skill:rust", name: "Rust" }],
      education: [{ ...content.education[0], endYear: 2019 }],
    }
    expect(verifyResumeContent(tampered, PROFILE_FACTS)).toEqual({
      "experiences.0": "unknown_fact",
      "skills.3": "unknown_fact",
      "education.0": "unknown_fact",
    })
  })

  it("rejects fact-origin text that is not in the fact and assisted text that adds claims", () => {
    const content = compose()
    const tampered: ResumeContent = {
      ...content,
      summary: { text: "Award-winning engineer.", ref: "summary", origin: "fact" },
      experiences: [
        {
          ...content.experiences[0],
          bullets: [{ text: "Cut processing time by 90%.", ref: "experience:exp-1", origin: "assisted" }],
        },
        content.experiences[1],
      ],
    }
    expect(verifyResumeContent(tampered, PROFILE_FACTS)).toEqual({
      summary: "unknown_fact",
      "experiences.0.bullets.0": "unsupported_number",
    })
  })

  it("rejects text linked to another fact and duplicated items", () => {
    const content = compose()
    const tampered: ResumeContent = {
      ...content,
      experiences: [
        {
          ...content.experiences[0],
          bullets: [{ text: "Gère les équipes.", ref: "experience:exp-2", origin: "fact" }],
        },
        content.experiences[0],
      ],
    }
    expect(verifyResumeContent(tampered, PROFILE_FACTS)).toMatchObject({
      "experiences.1": "duplicate",
      "experiences.0.bullets.0": "unknown_fact",
    })
  })
})

describe("applyWordingProposal", () => {
  it("builds a request with the target language and only fact-backed text", () => {
    const request = wordingRequestOf({ ...compose(), language: "fr" }, PROFILE_FACTS)
    expect(request.language).toBe("fr")
    expect(request.experiences.map((entry) => entry.ref)).toEqual(["experience:exp-1", "experience:exp-2"])
    expect(request.projects.map((entry) => entry.ref)).toEqual(["project:proj-1"])
  })

  it("keeps supported proposals and falls back to fact text for rejected ones", () => {
    const content = compose()
    const outcome = applyWordingProposal(content, PROFILE_FACTS, {
      headline: "Backend engineer",
      summary: "Backend engineer focused on payment systems, reliable APIs, and Kubernetes.",
      experiences: [
        {
          ref: "experience:exp-1",
          description: "Built the services behind the order pipeline.",
          bullets: ["Migrated the order pipeline to Kafka.", "Cut processing time by 40%."],
        },
        { ref: "experience:exp-2", description: null, bullets: ["Leads the teams and talks with clients."] },
        { ref: "experience:unknown", description: "Invented role.", bullets: [] },
      ],
      projects: [{ ref: "project:proj-1", description: "Maintains an open source ledger library." }],
    })

    expect(outcome).not.toBeNull()
    const result = outcome!
    expect(result.content.summary).toEqual(content.summary)
    expect(result.content.experiences[0].description).toEqual({
      text: "Built the services behind the order pipeline.",
      ref: "experience:exp-1",
      origin: "assisted",
    })
    expect(result.content.experiences[1].bullets).toEqual(content.experiences[1].bullets)
    expect(result.content.experiences).toHaveLength(2)
    expect(result.content.projects[0].description?.origin).toBe("assisted")
    expect(result.rejected).toHaveLength(2)
    expect(result.rejected).toEqual(
      expect.arrayContaining([
        { ref: "summary", reason: "unsupported_term" },
        { ref: "experience:exp-2", reason: "inflated_claim" },
      ]),
    )
    expect(verifyResumeContent(result.content, PROFILE_FACTS)).toEqual({})
  })

  it("returns null for output that does not match the schema", () => {
    expect(applyWordingProposal(compose(), PROFILE_FACTS, { headline: 3 })).toBeNull()
  })
})

describe("applyResumeEdit", () => {
  function editOf(content: ResumeContent) {
    return {
      baseVersionId: "00000000-0000-4000-8000-000000000099",
      baseContentHash: computeResumeContentHash(content),
      headline: content.headline?.text ?? null,
      summary: content.summary?.text ?? null,
      experiences: content.experiences.map((item) => ({
        ref: item.ref,
        description: item.description?.text ?? null,
        bullets: item.bullets.map((bullet) => bullet.text),
      })),
      projects: content.projects.map((item) => ({ ref: item.ref, description: item.description?.text ?? null })),
      education: content.education.map((item) => item.ref),
      certifications: content.certifications.map((item) => item.ref),
      skills: content.skills.map((item) => item.ref),
      languages: content.languages.map((item) => item.ref),
      links: content.links.map((item) => item.ref),
    }
  }

  it("reorders, hides, and rewords items while keeping fact links", () => {
    const base = compose()
    const edit = editOf(base)
    const outcome = applyResumeEdit(base, PROFILE, {
      ...edit,
      templateKey: "modern",
      summary: null,
      experiences: [
        { ...edit.experiences[1], bullets: ["Manages the teams and communicates with clients."] },
        edit.experiences[0],
      ],
      skills: [edit.skills[1], edit.skills[0]],
      links: [],
    })

    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.content.template).toEqual({ key: "modern", version: 1 })
    expect(outcome.content.summary).toBeNull()
    expect(outcome.content.experiences.map((item) => item.ref)).toEqual(["experience:exp-2", "experience:exp-1"])
    expect(outcome.content.experiences[0].bullets[0].origin).toBe("edited")
    expect(outcome.content.experiences[1].bullets[0].origin).toBe("fact")
    expect(outcome.content.skills.map((item) => item.name)).toEqual(["TypeScript", "Kafka"])
    expect(verifyResumeContent(outcome.content, PROFILE_FACTS)).toEqual({})
  })

  it("refuses items that are not in the profile", () => {
    const base = compose()
    const outcome = applyResumeEdit(base, PROFILE, {
      ...editOf(base),
      skills: ["skill:rust", "skill:kafka", "skill:kafka"],
    })
    expect(outcome).toEqual({ ok: false, issues: { "skills.0": "unknown_fact", "skills.2": "duplicate" } })
  })

  it("leaves edited claims to verification, which rejects invented results", () => {
    const base = compose()
    const edit = editOf(base)
    const outcome = applyResumeEdit(base, PROFILE, {
      ...edit,
      experiences: [{ ...edit.experiences[0], bullets: ["Increased revenue by 200%."] }, edit.experiences[1]],
    })
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(verifyResumeContent(outcome.content, PROFILE_FACTS)).toEqual({
      "experiences.0.bullets.0": "unsupported_number",
    })
  })
})
