import "server-only"
import { createHash } from "node:crypto"
import type {
  ResumeContent,
  ResumeExperienceItem,
  ResumeFactRef,
  ResumeGenerationRequest,
  ResumeKind,
  ResumeProfileFacts,
  ResumeProfileSnapshot,
  ResumeTemplateRef,
  ResumeText,
} from "@/modules/resume/@types"
import { RESUME_GENERATOR_VERSION, RESUME_LIMITS, RESUME_RENDERER_VERSION } from "@/modules/resume/constants/resume"
import { RESUME_TEMPLATES } from "@/modules/resume/constants/templates"

const BULLET_PREFIX = /^\s*(?:[•·▪◦‣*-]|\d+[.)])\s+/u

export const factRef = {
  headline: (): ResumeFactRef => "headline",
  summary: (): ResumeFactRef => "summary",
  experience: (id: string): ResumeFactRef => `experience:${id}`,
  education: (id: string): ResumeFactRef => `education:${id}`,
  project: (id: string): ResumeFactRef => `project:${id}`,
  certification: (id: string): ResumeFactRef => `certification:${id}`,
  skill: (name: string): ResumeFactRef => `skill:${name.normalize("NFC").trim().toLowerCase()}`,
  language: (name: string): ResumeFactRef => `language:${name.normalize("NFC").trim().toLowerCase()}`,
  link: (url: string): ResumeFactRef => `link:${url.trim()}`,
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical((value as Record<string, unknown>)[key])]),
    )
  }
  return value
}

export function sha256Hex(value: string | Uint8Array) {
  return createHash("sha256").update(value).digest("hex")
}

export function computeResumeContentHash(content: ResumeContent) {
  return sha256Hex(JSON.stringify(canonical(content)))
}

export function templateRefOf(key: ResumeGenerationRequest["templateKey"]): ResumeTemplateRef {
  return { key, version: RESUME_TEMPLATES[key].version }
}

export function computeGenerationFingerprint(input: {
  kind: ResumeKind
  profileContentHash: string
  request: ResumeGenerationRequest
  holderName: string | null
  modelKey: string | null
}) {
  return sha256Hex(
    JSON.stringify(
      canonical({
        generator: RESUME_GENERATOR_VERSION,
        kind: input.kind,
        profile: input.profileContentHash,
        template: templateRefOf(input.request.templateKey),
        language: input.request.language,
        assistance: input.request.assistance,
        holderName: input.holderName,
        model: input.request.assistance === "ai" ? input.modelKey : null,
      }),
    ),
  )
}

export function computeRenderFingerprint(contentHash: string) {
  return sha256Hex(JSON.stringify({ renderer: RESUME_RENDERER_VERSION, content: contentHash }))
}

export function cleanHolderName(name: string | null | undefined) {
  const clean = (name ?? "").normalize("NFC").replace(/\s+/gu, " ").trim()
  return clean === "" ? null : clean.slice(0, RESUME_LIMITS.holderName)
}

function factText(text: string, ref: ResumeFactRef): ResumeText {
  return { text, ref, origin: "fact" }
}

export function splitSummary(summary: string | null): { description: string | null; bullets: string[] } {
  if (summary === null || summary.trim() === "") return { description: null, bullets: [] }
  const lines = summary.split(/\r?\n/u).map((line) => line.trim()).filter((line) => line !== "")
  const bullets = lines.filter((line) => BULLET_PREFIX.test(line)).map((line) => line.replace(BULLET_PREFIX, "").trim())
  const prose = lines.filter((line) => !BULLET_PREFIX.test(line)).join(" ").trim()
  return { description: prose === "" ? null : prose, bullets: bullets.filter((bullet) => bullet !== "") }
}

function composeExperience(fact: ResumeProfileFacts["experiences"][number]): ResumeExperienceItem {
  const ref = factRef.experience(fact.id)
  const { description, bullets } = splitSummary(fact.summary)
  return {
    ref,
    title: fact.title,
    organization: fact.organization,
    location: fact.location,
    employmentType: fact.employmentType,
    startMonth: fact.startMonth,
    endMonth: fact.endMonth,
    current: fact.current,
    description: description === null ? null : factText(description, ref),
    bullets: bullets.slice(0, RESUME_LIMITS.bullets).map((bullet) => factText(bullet, ref)),
  }
}

export function composeResumeContent(input: {
  kind: ResumeKind
  profile: ResumeProfileSnapshot
  request: ResumeGenerationRequest
  holderName: string | null
}): ResumeContent {
  const { facts } = input.profile
  return {
    kind: input.kind,
    language: input.request.language,
    template: templateRefOf(input.request.templateKey),
    holderName: input.holderName,
    headline: facts.headline === null ? null : factText(facts.headline, factRef.headline()),
    summary: facts.summary === null ? null : factText(facts.summary.trim(), factRef.summary()),
    experiences: facts.experiences.map(composeExperience),
    education: facts.education.map((fact) => ({
      ref: factRef.education(fact.id),
      institution: fact.institution,
      qualification: fact.qualification,
      fieldOfStudy: fact.fieldOfStudy,
      startYear: fact.startYear,
      endYear: fact.endYear,
    })),
    projects: facts.projects.map((fact) => {
      const ref = factRef.project(fact.id)
      return {
        ref,
        name: fact.name,
        role: fact.role,
        url: fact.url,
        startMonth: fact.startMonth,
        endMonth: fact.endMonth,
        description: fact.summary === null || fact.summary.trim() === "" ? null : factText(fact.summary.trim(), ref),
        skills: [...fact.skills],
      }
    }),
    certifications: facts.certifications.map((fact) => ({
      ref: factRef.certification(fact.id),
      name: fact.name,
      issuer: fact.issuer,
      issueMonth: fact.issueMonth,
      expiryMonth: fact.expiryMonth,
      credentialUrl: fact.credentialUrl,
    })),
    skills: facts.skills.map((fact) => ({ ref: factRef.skill(fact.name), name: fact.name })),
    languages: facts.languages.map((fact) => ({ ref: factRef.language(fact.name), name: fact.name, level: fact.level })),
    links: facts.links.map((fact) => ({ ref: factRef.link(fact.url), kind: fact.kind, url: fact.url })),
  }
}

export function claimVocabulary(facts: ResumeProfileFacts) {
  const terms = new Set<string>()
  for (const skill of facts.skills) terms.add(skill.name)
  for (const project of facts.projects) for (const skill of project.skills) terms.add(skill)
  for (const experience of facts.experiences) terms.add(experience.organization)
  for (const education of facts.education) terms.add(education.institution)
  return [...terms].filter((term) => term.trim().length > 1)
}

export function claimSourceText(facts: ResumeProfileFacts, ref: ResumeFactRef): string | null {
  if (ref === "headline") return facts.headline
  if (ref === "summary") return facts.summary
  const [section, ...rest] = ref.split(":")
  const key = rest.join(":")
  if (section === "experience") {
    const fact = facts.experiences.find((candidate) => candidate.id === key)
    return fact ? [fact.title, fact.organization, fact.location ?? "", fact.summary ?? ""].join("\n") : null
  }
  if (section === "project") {
    const fact = facts.projects.find((candidate) => candidate.id === key)
    return fact ? [fact.name, fact.role ?? "", fact.skills.join(", "), fact.summary ?? ""].join("\n") : null
  }
  return null
}
