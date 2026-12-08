import type { ProfileFormValues } from "@/modules/onboarding/hooks/profile-entry-values"
import type { CvImportProposal } from "@/modules/professional-profile/@types"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { urlComparisonKey } from "@/modules/professional-profile/validators/profile-links"
import { foldText } from "@/modules/professional-profile/validators/skill-text"

export const CV_REVIEW_SECTIONS = [
  "profile",
  "experiences",
  "education",
  "skills",
  "projects",
  "languages",
  "certifications",
  "links",
] as const

export type CvReviewSection = (typeof CV_REVIEW_SECTIONS)[number]

export type CvReviewStatus = "new" | "duplicate" | "replaces" | "over_limit"

export type CvReviewMissing = "startMonth" | "endMonth"

export type CvReviewItem = {
  key: string
  section: CvReviewSection
  field: "headline" | "summary" | null
  index: number
  status: CvReviewStatus
  missing: readonly CvReviewMissing[]
}

type ListSection = Exclude<CvReviewSection, "profile">

const LIST_LIMITS: Record<ListSection, number> = {
  experiences: PROFILE_LIMITS.experiences,
  education: PROFILE_LIMITS.education,
  skills: PROFILE_LIMITS.skills,
  projects: PROFILE_LIMITS.projects,
  languages: PROFILE_LIMITS.languages,
  certifications: PROFILE_LIMITS.certifications,
  links: PROFILE_LIMITS.links,
}

function joinFolded(...values: readonly (string | null | undefined)[]) {
  return values.map((value) => foldText(value ?? "")).join("|")
}

function existingKeys(values: ProfileFormValues): Record<ListSection, Set<string>> {
  return {
    experiences: new Set(values.experiences.map((entry) => joinFolded(entry.title, entry.organization, entry.startMonth))),
    education: new Set(values.education.map((entry) => joinFolded(entry.institution, entry.qualification))),
    skills: new Set(values.skills.map((skill) => foldText(skill.name))),
    projects: new Set(values.projects.map((project) => foldText(project.name))),
    languages: new Set(values.languages.map((language) => foldText(language.name))),
    certifications: new Set(values.certifications.map((entry) => joinFolded(entry.name, entry.issuer))),
    links: new Set(values.links.map((link) => urlComparisonKey(link.url))),
  }
}

function proposalKeys(proposal: CvImportProposal): Record<ListSection, string[]> {
  return {
    experiences: proposal.experiences.map((entry) => joinFolded(entry.title, entry.organization, entry.startMonth)),
    education: proposal.education.map((entry) => joinFolded(entry.institution, entry.qualification)),
    skills: proposal.skills.map((skill) => foldText(skill)),
    projects: proposal.projects.map((project) => foldText(project.name)),
    languages: proposal.languages.map((language) => foldText(language.name)),
    certifications: proposal.certifications.map((entry) => joinFolded(entry.name, entry.issuer)),
    links: proposal.links.map((link) => urlComparisonKey(link.url)),
  }
}

function missingOf(section: ListSection, proposal: CvImportProposal, index: number): CvReviewMissing[] {
  if (section !== "experiences") return []
  const entry = proposal.experiences[index]
  const missing: CvReviewMissing[] = []
  if (entry.startMonth === "") missing.push("startMonth")
  if (!entry.current && entry.endMonth === "") missing.push("endMonth")
  return missing
}

function textStatus(current: string, proposed: string): CvReviewStatus {
  if (current.trim() === "") return "new"
  return foldText(current) === foldText(proposed) ? "duplicate" : "replaces"
}

export function buildCvReview(proposal: CvImportProposal, values: ProfileFormValues): CvReviewItem[] {
  const items: CvReviewItem[] = []
  if (proposal.headline !== "") {
    items.push({
      key: "profile:headline",
      section: "profile",
      field: "headline",
      index: 0,
      status: textStatus(values.headline ?? "", proposal.headline),
      missing: [],
    })
  }
  if (proposal.summary !== "") {
    items.push({
      key: "profile:summary",
      section: "profile",
      field: "summary",
      index: 0,
      status: textStatus(values.summary ?? "", proposal.summary),
      missing: [],
    })
  }

  const existing = existingKeys(values)
  const proposed = proposalKeys(proposal)
  for (const section of CV_REVIEW_SECTIONS) {
    if (section === "profile") continue
    let room = LIST_LIMITS[section] - existing[section].size
    const seen = new Set(existing[section])
    proposed[section].forEach((key, index) => {
      const duplicate = seen.has(key)
      seen.add(key)
      const status: CvReviewStatus = duplicate ? "duplicate" : room > 0 ? "new" : "over_limit"
      if (status === "new") room -= 1
      items.push({
        key: `${section}:${index}`,
        section,
        field: null,
        index,
        status,
        missing: missingOf(section, proposal, index),
      })
    })
  }
  return items
}

export function defaultCvSelection(items: readonly CvReviewItem[]) {
  return new Set(items.filter((item) => item.status === "new").map((item) => item.key))
}

export function isSelectable(item: CvReviewItem) {
  return item.status === "new" || item.status === "replaces"
}

export function applyCvImport(
  values: ProfileFormValues,
  proposal: CvImportProposal,
  items: readonly CvReviewItem[],
  selected: ReadonlySet<string>,
  newId: () => string = () => crypto.randomUUID(),
): { values: ProfileFormValues; added: number } {
  const chosen = items.filter((item) => selected.has(item.key) && isSelectable(item))
  const indexes = (section: CvReviewSection) =>
    chosen.filter((item) => item.section === section).map((item) => item.index)
  const origin = "cv_import" as const
  const room = (section: ListSection, current: number) => Math.max(0, LIST_LIMITS[section] - current)
  const take = <T,>(section: ListSection, current: number, list: readonly T[]) =>
    indexes(section)
      .map((index) => list[index])
      .slice(0, room(section, current))

  const headline = chosen.some((item) => item.field === "headline") ? proposal.headline : values.headline
  const summary = chosen.some((item) => item.field === "summary") ? proposal.summary : values.summary

  const experiences = take("experiences", values.experiences.length, proposal.experiences).map((entry) => ({
    id: newId(),
    ...entry,
    origin,
  }))
  const education = take("education", values.education.length, proposal.education).map((entry) => ({
    id: newId(),
    ...entry,
    origin,
  }))
  const skills = take("skills", values.skills.length, proposal.skills).map((name) => ({ name, origin }))
  const projects = take("projects", values.projects.length, proposal.projects).map((project) => ({
    id: newId(),
    ...project,
    skills: [...project.skills],
    origin,
  }))
  const languages = take("languages", values.languages.length, proposal.languages).map((language) => ({
    ...language,
    origin,
  }))
  const certifications = take("certifications", values.certifications.length, proposal.certifications).map(
    (certification) => ({ id: newId(), ...certification, origin }),
  )
  const links = take("links", values.links.length, proposal.links).map((link) => ({ url: link.url, origin }))

  const added =
    (headline !== values.headline ? 1 : 0) +
    (summary !== values.summary ? 1 : 0) +
    experiences.length +
    education.length +
    skills.length +
    projects.length +
    languages.length +
    certifications.length +
    links.length

  return {
    added,
    values: {
      ...values,
      headline,
      summary,
      experiences: [...values.experiences, ...experiences],
      education: [...values.education, ...education],
      skills: [...values.skills, ...skills],
      projects: [...values.projects, ...projects],
      languages: [...values.languages, ...languages],
      certifications: [...values.certifications, ...certifications],
      links: [...values.links, ...links],
    },
  }
}
