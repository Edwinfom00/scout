import type { ResumeContent, ResumeIssues, ResumeTemplateKey } from "@/modules/resume/@types"
import type { ResumeEditInput } from "@/modules/resume/validators/resume"
import type { ResumeEditFormValues } from "@/modules/onboarding/validators/resume-edit-form"

export const RESUME_EDIT_LIST_SECTIONS = [
  "experiences",
  "projects",
  "education",
  "certifications",
  "skills",
  "languages",
  "links",
] as const

export type ResumeEditListSection = (typeof RESUME_EDIT_LIST_SECTIONS)[number]

export type ResumeEditIssueReason = ResumeIssues[string]

export type ResumeEditIssue = { path: string; reason: ResumeEditIssueReason }

export type ResumeEditCatalog = {
  [Section in ResumeEditListSection]: ReadonlyMap<string, ResumeContent[Section][number]>
}

type RefItem = { ref: string }

function withExcluded<Item extends RefItem>(current: readonly Item[], facts: readonly Item[] | undefined) {
  const included = new Set(current.map((item) => item.ref))
  return [
    ...current.map((item) => ({ item, included: true })),
    ...(facts ?? []).filter((item) => !included.has(item.ref)).map((item) => ({ item, included: false })),
  ]
}

function refList<Item extends RefItem>(current: readonly Item[], facts: readonly Item[] | undefined) {
  return withExcluded(current, facts).map(({ item, included }) => ({ ref: item.ref, included }))
}

function catalogSection<Item extends RefItem>(current: readonly Item[], facts: readonly Item[] | undefined) {
  return new Map(withExcluded(current, facts).map(({ item }) => [item.ref, item]))
}

export function resumeEditCatalogOf(content: ResumeContent, factContent: ResumeContent | null): ResumeEditCatalog {
  return {
    experiences: catalogSection(content.experiences, factContent?.experiences),
    projects: catalogSection(content.projects, factContent?.projects),
    education: catalogSection(content.education, factContent?.education),
    certifications: catalogSection(content.certifications, factContent?.certifications),
    skills: catalogSection(content.skills, factContent?.skills),
    languages: catalogSection(content.languages, factContent?.languages),
    links: catalogSection(content.links, factContent?.links),
  }
}

export function resumeEditFormValuesOf(content: ResumeContent, factContent: ResumeContent | null): ResumeEditFormValues {
  return {
    templateKey: content.template.key,
    headline: {
      included: content.headline !== null,
      text: content.headline?.text ?? factContent?.headline?.text ?? "",
    },
    summary: {
      included: content.summary !== null,
      text: content.summary?.text ?? factContent?.summary?.text ?? "",
    },
    experiences: withExcluded(content.experiences, factContent?.experiences).map(({ item, included }) => ({
      ref: item.ref,
      included,
      description: item.description?.text ?? "",
      bullets: item.bullets.map((bullet) => ({ text: bullet.text })),
    })),
    projects: withExcluded(content.projects, factContent?.projects).map(({ item, included }) => ({
      ref: item.ref,
      included,
      description: item.description?.text ?? "",
    })),
    education: refList(content.education, factContent?.education),
    certifications: refList(content.certifications, factContent?.certifications),
    skills: refList(content.skills, factContent?.skills),
    languages: refList(content.languages, factContent?.languages),
    links: refList(content.links, factContent?.links),
  }
}

function filled(text: string) {
  const clean = text.trim()
  return clean === "" ? null : clean
}

function includedRefs(items: readonly { ref: string; included: boolean }[]) {
  return items.filter((item) => item.included).map((item) => item.ref)
}

export function resumeEditInputOf(
  base: { id: string; contentHash: string },
  values: ResumeEditFormValues,
): ResumeEditInput {
  return {
    baseVersionId: base.id,
    baseContentHash: base.contentHash,
    templateKey: values.templateKey,
    headline: values.headline.included ? filled(values.headline.text) : null,
    summary: values.summary.included ? filled(values.summary.text) : null,
    experiences: values.experiences
      .filter((item) => item.included)
      .map((item) => ({
        ref: item.ref,
        description: filled(item.description),
        bullets: item.bullets.flatMap((bullet) => filled(bullet.text) ?? []),
      })),
    projects: values.projects
      .filter((item) => item.included)
      .map((item) => ({ ref: item.ref, description: filled(item.description) })),
    education: includedRefs(values.education),
    certifications: includedRefs(values.certifications),
    skills: includedRefs(values.skills),
    languages: includedRefs(values.languages),
    links: includedRefs(values.links),
  }
}

export function resumeTemplateEditOf(
  base: { id: string; contentHash: string; content: ResumeContent },
  templateKey: ResumeTemplateKey,
): ResumeEditInput {
  return resumeEditInputOf(base, { ...resumeEditFormValuesOf(base.content, null), templateKey })
}

function formIndexOf(items: readonly { included: boolean }[], includedIndex: number) {
  let seen = -1
  for (const [index, item] of items.entries()) {
    if (!item.included) continue
    seen += 1
    if (seen === includedIndex) return index
  }
  return null
}

function bulletIndexOf(bullets: readonly { text: string }[], filledIndex: number) {
  let seen = -1
  for (const [index, bullet] of bullets.entries()) {
    if (filled(bullet.text) === null) continue
    seen += 1
    if (seen === filledIndex) return index
  }
  return null
}

function isListSection(section: string): section is ResumeEditListSection {
  return (RESUME_EDIT_LIST_SECTIONS as readonly string[]).includes(section)
}

function listIssuePath(values: ResumeEditFormValues, section: ResumeEditListSection, rest: readonly string[]) {
  const [position, field, bullet] = rest
  const index = formIndexOf(values[section], Number(position))
  if (index === null) return null
  const item = `${section}.${index}`
  if (field === "description") return `${item}.description`
  if (field === "bullets" && section === "experiences" && bullet !== undefined) {
    const bulletIndex = bulletIndexOf(values.experiences[index].bullets, Number(bullet))
    return bulletIndex === null ? `${item}.bullets` : `${item}.bullets.${bulletIndex}.text`
  }
  if (field === "bullets") return `${item}.bullets`
  return item
}

export function resumeEditIssuesOf(issues: ResumeIssues, values: ResumeEditFormValues): ResumeEditIssue[] {
  return Object.entries(issues).flatMap(([key, reason]) => {
    const [section, ...rest] = key.split(".")
    if (section === "headline" || section === "summary") return [{ path: `${section}.text`, reason }]
    if (!isListSection(section)) return []
    const path = listIssuePath(values, section, rest)
    return path === null ? [] : [{ path, reason }]
  })
}
