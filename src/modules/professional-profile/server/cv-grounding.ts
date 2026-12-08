import "server-only"
import type {
  CvCertificationItem,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageItem,
  CvProjectItem,
  LanguageLevel,
} from "@/modules/professional-profile/@types"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { resolveUrlPlaceholder } from "@/modules/professional-profile/server/cv-redaction"
import {
  groundedMonth,
  groundedSummary,
  groundedText,
  groundEducationProposal,
  groundExperienceProposal,
  singleLine,
} from "@/modules/professional-profile/server/entry-proposal"
import type { CvModelOutput } from "@/modules/professional-profile/validators/cv-import"
import { isMonth, monthOf, yearOfMonth } from "@/modules/professional-profile/validators/profile-dates"
import { foldText, mentionedIn } from "@/modules/professional-profile/validators/skill-text"

export type CvSource = {
  raw: string
  folded: string
  urls: ReadonlyMap<string, string>
  now: Date
}

const MIN_SUMMARY_WORD_COVERAGE = 0.7
const SIGNIFICANT_WORD_LENGTH = 4

const LEVEL_LEXICON: Record<LanguageLevel, readonly string[]> = {
  native: ["native", "mother tongue", "first language", "bilingual", "maternelle", "langue maternelle", "bilingue", "muttersprache", "langue natale"],
  fluent: ["fluent", "fluently", "fluency", "c2", "courant", "couramment", "fliessend", "full professional"],
  professional: ["professional", "professionnel", "professional working", "advanced", "avance", "c1", "b2", "verhandlungssicher", "business"],
  conversational: ["conversational", "intermediate", "intermediaire", "b1", "conversation", "gute kenntnisse", "limited working"],
  basic: ["basic", "beginner", "elementary", "debutant", "notions", "scolaire", "a1", "a2", "grundkenntnisse"],
}

const LEVEL_WINDOW_AFTER = /^[^,;|•·\n]{0,40}/u
const LEVEL_WINDOW_BEFORE = /[^,;|•·\n]{0,24}$/u

export function createCvSource(raw: string, urls: ReadonlyMap<string, string>, now: Date): CvSource {
  return { raw, folded: foldText(raw), urls, now }
}

function significantWords(value: string) {
  return foldText(value)
    .split(" ")
    .filter((word) => word.length >= SIGNIFICANT_WORD_LENGTH && !/^\d+$/u.test(word))
}

function drawnFromSource(source: CvSource, text: string) {
  const words = significantWords(text)
  if (words.length === 0) return false
  const sourceWords = new Set(source.folded.split(" "))
  const covered = words.filter((word) => sourceWords.has(word)).length
  return covered / words.length >= MIN_SUMMARY_WORD_COVERAGE
}

function groundedParagraph(source: CvSource, value: string | null) {
  const summary = groundedSummary(source.raw, value)
  return summary !== "" && drawnFromSource(source, summary) ? summary : ""
}

function withoutUnknownFields<T extends { unknownFields: unknown }>(proposal: T): Omit<T, "unknownFields"> {
  return Object.fromEntries(Object.entries(proposal).filter(([key]) => key !== "unknownFields")) as Omit<
    T,
    "unknownFields"
  >
}

function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string, limit: number) {
  const seen = new Set<string>()
  const kept: T[] = []
  for (const item of items) {
    const key = keyOf(item)
    if (key === "" || seen.has(key)) continue
    seen.add(key)
    kept.push(item)
    if (kept.length === limit) break
  }
  return kept
}

function groundedFutureMonth(source: CvSource, value: string | null, latestYear: number) {
  const month = (value ?? "").trim()
  if (!isMonth(month)) return ""
  const year = yearOfMonth(month)
  if (year < PROFILE_LIMITS.earliestYear || year > latestYear) return ""
  return source.raw.includes(String(year)) ? month : ""
}

export function groundCvProfile(source: CvSource, output: CvModelOutput<"profile">) {
  return {
    headline: groundedText(source.folded, output.headline, PROFILE_LIMITS.headline),
    summary: groundedParagraph(source, output.summary),
  }
}

export function groundCvExperiences(source: CvSource, output: CvModelOutput<"experiences">): CvExperienceItem[] {
  const items = output.experiences.flatMap((experience) => {
    const proposal = groundExperienceProposal(source.raw, experience, source.now)
    if (proposal === null || proposal.title === "" || proposal.organization === "") return []
    const item = withoutUnknownFields(proposal)
    return [{ ...item, summary: item.summary !== "" && drawnFromSource(source, item.summary) ? item.summary : "" }]
  })
  return uniqueBy(
    items,
    (item) => [item.title, item.organization, item.startMonth].map(foldText).join("|"),
    PROFILE_LIMITS.experiences,
  )
}

export function groundCvEducation(source: CvSource, output: CvModelOutput<"education">): CvEducationItem[] {
  const items = output.education.flatMap((entry) => {
    const proposal = groundEducationProposal(source.raw, entry, source.now)
    if (proposal === null || proposal.qualification === "" || proposal.institution === "") return []
    return [withoutUnknownFields(proposal)]
  })
  return uniqueBy(
    items,
    (item) => [item.institution, item.qualification].map(foldText).join("|"),
    PROFILE_LIMITS.education,
  )
}

function groundedSkillNames(source: CvSource, names: readonly string[], limit: number) {
  const skills = names.flatMap((name) => {
    const skill = singleLine(name, PROFILE_LIMITS.skill + 1)
    return skill.length <= PROFILE_LIMITS.skill && mentionedIn(source.folded, skill) ? [skill] : []
  })
  return uniqueBy(skills, foldText, limit)
}

export function groundCvSkills(source: CvSource, output: CvModelOutput<"skills">): string[] {
  return groundedSkillNames(source, output.skills, PROFILE_LIMITS.skills)
}

export function groundCvProjects(source: CvSource, output: CvModelOutput<"projects">): CvProjectItem[] {
  const currentMonth = monthOf(source.now)
  const items = output.projects.flatMap((project) => {
    const name = groundedText(source.folded, project.name, PROFILE_LIMITS.projectName)
    if (name === "") return []
    const startMonth = groundedMonth(source.raw, project.startMonth, currentMonth)
    const statedEnd = groundedMonth(source.raw, project.endMonth, currentMonth)
    return [
      {
        name,
        role: groundedText(source.folded, project.role, PROFILE_LIMITS.projectRole),
        url: resolveUrlPlaceholder(project.url, source.urls),
        startMonth,
        endMonth: startMonth !== "" && statedEnd !== "" && statedEnd < startMonth ? "" : statedEnd,
        summary: groundedParagraph(source, project.summary),
        skills: groundedSkillNames(source, project.skills, PROFILE_LIMITS.projectSkills),
      },
    ]
  })
  return uniqueBy(items, (item) => foldText(item.name), PROFILE_LIMITS.projects)
}

function levelWindow(raw: string, name: string) {
  const foldedRaw = raw.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase("en")
  const foldedName = name.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase("en")
  const pattern = new RegExp(`(^|[^\\p{L}])${foldedName.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?![\\p{L}])`, "u")
  const match = pattern.exec(foldedRaw)
  if (match === null) return ""
  const start = match.index + match[1].length
  const end = start + foldedName.length
  const before = foldedRaw.slice(0, start).match(LEVEL_WINDOW_BEFORE)?.[0] ?? ""
  const after = foldedRaw.slice(end).match(LEVEL_WINDOW_AFTER)?.[0] ?? ""
  return foldText(`${before} ${after}`)
}

export function levelStatedNear(raw: string, name: string, level: LanguageLevel) {
  const window = ` ${levelWindow(raw, name)} `
  return LEVEL_LEXICON[level].some((term) => window.includes(` ${foldText(term)} `))
}

export function groundCvLanguages(source: CvSource, output: CvModelOutput<"languages">): CvLanguageItem[] {
  const items = output.languages.flatMap((language): CvLanguageItem[] => {
    const name = groundedText(source.folded, language.name, PROFILE_LIMITS.language)
    if (name === "") return []
    const level = language.level !== null && levelStatedNear(source.raw, name, language.level) ? language.level : ""
    return [{ name, level }]
  })
  return uniqueBy(items, (item) => foldText(item.name), PROFILE_LIMITS.languages)
}

export function groundCvCertifications(
  source: CvSource,
  output: CvModelOutput<"certifications">,
): CvCertificationItem[] {
  const currentMonth = monthOf(source.now)
  const latestExpiryYear = source.now.getUTCFullYear() + PROFILE_LIMITS.certificationYearsAhead
  const items = output.certifications.flatMap((certification) => {
    const name = groundedText(source.folded, certification.name, PROFILE_LIMITS.certificationName)
    if (name === "") return []
    const issueMonth = groundedMonth(source.raw, certification.issueMonth, currentMonth)
    const statedExpiry = groundedFutureMonth(source, certification.expiryMonth, latestExpiryYear)
    return [
      {
        name,
        issuer: groundedText(source.folded, certification.issuer, PROFILE_LIMITS.issuer),
        issueMonth,
        expiryMonth: issueMonth !== "" && statedExpiry !== "" && statedExpiry < issueMonth ? "" : statedExpiry,
        credentialUrl: resolveUrlPlaceholder(certification.credentialUrl, source.urls),
      },
    ]
  })
  return uniqueBy(
    items,
    (item) => [item.name, item.issuer].map(foldText).join("|"),
    PROFILE_LIMITS.certifications,
  )
}
