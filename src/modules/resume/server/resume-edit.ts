import "server-only"
import type {
  ResumeContent,
  ResumeFactRef,
  ResumeIssues,
  ResumeProfileSnapshot,
  ResumeText,
} from "@/modules/resume/@types"
import { composeResumeContent, templateRefOf } from "@/modules/resume/server/resume-content"
import type { ResumeEditInput } from "@/modules/resume/validators/resume"

export type EditOutcome = { ok: true; content: ResumeContent } | { ok: false; issues: ResumeIssues }

function previousTexts(base: ResumeContent) {
  const texts = new Map<string, ResumeText>()
  const remember = (text: ResumeText | null) => {
    if (text !== null) texts.set(`${text.ref}\u0000${text.text}`, text)
  }
  remember(base.headline)
  remember(base.summary)
  for (const item of base.experiences) {
    remember(item.description)
    item.bullets.forEach(remember)
  }
  for (const item of base.projects) remember(item.description)
  return texts
}

function pick<Item extends { ref: ResumeFactRef }>(
  issues: ResumeIssues,
  section: string,
  available: readonly Item[],
  refs: readonly ResumeFactRef[],
): Item[] {
  const seen = new Set<string>()
  return refs.flatMap((ref, index) => {
    const item = available.find((candidate) => candidate.ref === ref)
    if (item === undefined) {
      issues[`${section}.${index}`] = "unknown_fact"
      return []
    }
    if (seen.has(ref)) {
      issues[`${section}.${index}`] = "duplicate"
      return []
    }
    seen.add(ref)
    return [item]
  })
}

export function applyResumeEdit(
  base: ResumeContent,
  profile: ResumeProfileSnapshot,
  input: ResumeEditInput,
): EditOutcome {
  const issues: ResumeIssues = {}
  const facts = composeResumeContent({
    kind: base.kind,
    profile,
    holderName: base.holderName,
    request: { templateKey: input.templateKey ?? base.template.key, language: base.language, assistance: "none" },
  })
  const known = previousTexts(base)
  const factTexts = previousTexts(facts)

  function textOf(ref: ResumeFactRef, value: string | null): ResumeText | null {
    if (value === null) return null
    const key = `${ref}\u0000${value}`
    return known.get(key) ?? factTexts.get(key) ?? { text: value, ref, origin: "edited" }
  }

  if (input.headline !== null && facts.headline === null) issues.headline = "unknown_fact"
  if (input.summary !== null && facts.summary === null) issues.summary = "unknown_fact"

  const experiences = pick(issues, "experiences", facts.experiences, input.experiences.map((item) => item.ref)).map(
    (item) => {
      const edit = input.experiences.find((candidate) => candidate.ref === item.ref)
      return {
        ...item,
        description: textOf(item.ref, edit?.description ?? null),
        bullets: (edit?.bullets ?? []).map((bullet) => textOf(item.ref, bullet) as ResumeText),
      }
    },
  )

  const projects = pick(issues, "projects", facts.projects, input.projects.map((item) => item.ref)).map((item) => ({
    ...item,
    description: textOf(item.ref, input.projects.find((candidate) => candidate.ref === item.ref)?.description ?? null),
  }))

  const content: ResumeContent = {
    ...base,
    template: templateRefOf(input.templateKey ?? base.template.key),
    headline: facts.headline === null ? null : textOf(facts.headline.ref, input.headline),
    summary: facts.summary === null ? null : textOf(facts.summary.ref, input.summary),
    experiences,
    projects,
    education: pick(issues, "education", facts.education, input.education),
    certifications: pick(issues, "certifications", facts.certifications, input.certifications),
    skills: pick(issues, "skills", facts.skills, input.skills),
    languages: pick(issues, "languages", facts.languages, input.languages),
    links: pick(issues, "links", facts.links, input.links),
  }

  if (Object.keys(issues).length > 0) return { ok: false, issues }
  return { ok: true, content }
}
