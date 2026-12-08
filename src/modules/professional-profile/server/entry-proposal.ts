import "server-only"
import type {
  EducationProposal,
  EntryProposalResult,
  ExperienceProposal,
  ProfileModel,
  SkillSuggestionResult,
} from "@/modules/professional-profile/@types"
import {
  EDUCATION_PROPOSAL_FIELDS,
  EXPERIENCE_PROPOSAL_FIELDS,
  PROFILE_LIMITS,
  SKILL_SUGGESTION_LIMITS,
} from "@/modules/professional-profile/constants/profile"
import {
  entryProposalRequestSchema,
  modelEducationSchema,
  modelExperienceSchema,
  modelSkillsSchema,
  skillSuggestionRequestSchema,
  type ModelEducation,
  type ModelExperience,
} from "@/modules/professional-profile/validators/entry-proposal"
import { isMonth, monthOf, yearOfMonth } from "@/modules/professional-profile/validators/profile-dates"

function fold(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

function singleLine(value: string | null, max: number) {
  return (value ?? "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, max)
}

function statedIn(source: string, value: string) {
  const folded = fold(value)
  return folded !== "" && ` ${source} `.includes(` ${folded} `)
}

function numbersIn(value: string) {
  return value.match(/\d+(?:[.,]\d+)?/g) ?? []
}

function groundedText(source: string, value: string | null, max: number) {
  const text = singleLine(value, max)
  return statedIn(source, text) ? text : ""
}

function groundedMonth(rawSource: string, value: string | null, currentMonth: string) {
  const month = (value ?? "").trim()
  if (!isMonth(month) || month > currentMonth) return ""
  if (yearOfMonth(month) < PROFILE_LIMITS.earliestYear) return ""
  return rawSource.includes(String(yearOfMonth(month))) ? month : ""
}

function groundedYear(rawSource: string, value: number | null, latestYear: number) {
  if (value === null || value < PROFILE_LIMITS.earliestYear || value > latestYear) return ""
  return rawSource.includes(String(value)) ? String(value) : ""
}

function wholeLinesWithin(text: string, max: number) {
  if (text.length <= max) return text
  const kept: string[] = []
  for (const line of text.split("\n")) {
    if ([...kept, line].join("\n").length > max) break
    kept.push(line)
  }
  return kept.length > 0 ? kept.join("\n") : text.slice(0, max)
}

function groundedSummary(rawSource: string, value: string | null) {
  const normalized = (value ?? "").normalize("NFC").replace(/\r\n?/g, "\n").trim()
  const summary = wholeLinesWithin(normalized, PROFILE_LIMITS.summary)
  const sourceNumbers = new Set(numbersIn(rawSource))
  return numbersIn(summary).every((number) => sourceNumbers.has(number)) ? summary : ""
}

export function groundExperienceProposal(
  rawSource: string,
  model: ModelExperience,
  now: Date,
): ExperienceProposal | null {
  const source = fold(rawSource)
  const currentMonth = monthOf(now)
  const current = model.current === true
  const startMonth = groundedMonth(rawSource, model.startMonth, currentMonth)
  const statedEnd = current ? "" : groundedMonth(rawSource, model.endMonth, currentMonth)
  const endMonth = startMonth !== "" && statedEnd !== "" && statedEnd < startMonth ? "" : statedEnd

  const fields: Omit<ExperienceProposal, "current" | "unknownFields"> = {
    title: groundedText(source, model.title, PROFILE_LIMITS.title),
    organization: groundedText(source, model.organization, PROFILE_LIMITS.organization),
    location: groundedText(source, model.location, PROFILE_LIMITS.location),
    employmentType: model.employmentType ?? "",
    startMonth,
    endMonth,
    summary: groundedSummary(rawSource, model.summary),
  }

  if (fields.title === "" && fields.organization === "") return null

  const unknownFields = EXPERIENCE_PROPOSAL_FIELDS.filter(
    (field) => fields[field] === "" && !(field === "endMonth" && current),
  )

  return { ...fields, current, unknownFields }
}

export function groundEducationProposal(
  rawSource: string,
  model: ModelEducation,
  now: Date,
): EducationProposal | null {
  const source = fold(rawSource)
  const currentYear = now.getUTCFullYear()
  const startYear = groundedYear(rawSource, model.startYear, currentYear)
  const statedEnd = groundedYear(rawSource, model.endYear, currentYear + PROFILE_LIMITS.educationYearsAhead)
  const endYear = startYear !== "" && statedEnd !== "" && Number(statedEnd) < Number(startYear) ? "" : statedEnd

  const fields: Omit<EducationProposal, "unknownFields"> = {
    qualification: groundedText(source, model.qualification, PROFILE_LIMITS.qualification),
    institution: groundedText(source, model.institution, PROFILE_LIMITS.institution),
    fieldOfStudy: groundedText(source, model.fieldOfStudy, PROFILE_LIMITS.fieldOfStudy),
    startYear,
    endYear,
  }

  if (fields.qualification === "" && fields.institution === "") return null

  return { ...fields, unknownFields: EDUCATION_PROPOSAL_FIELDS.filter((field) => fields[field] === "") }
}

export function cleanSkillSuggestions(names: readonly string[], exclude: readonly string[]) {
  const seen = new Set(exclude.map(fold))
  const skills: string[] = []
  for (const name of names) {
    const skill = singleLine(name, PROFILE_LIMITS.skill + 1)
    const key = fold(skill)
    if (key === "" || skill.length > PROFILE_LIMITS.skill || seen.has(key)) continue
    seen.add(key)
    skills.push(skill)
    if (skills.length === SKILL_SUGGESTION_LIMITS.results) break
  }
  return skills
}

export type EntryProposalServiceOptions = {
  model: ProfileModel
  clock?: () => Date
  onFailure?: (error: unknown) => void
}

export function createEntryProposalService({
  model,
  clock = () => new Date(),
  onFailure = () => undefined,
}: EntryProposalServiceOptions) {
  async function call<T>(run: () => Promise<T>): Promise<{ ok: true; output: T } | { ok: false }> {
    try {
      return { ok: true, output: await run() }
    } catch (error) {
      onFailure(error)
      return { ok: false }
    }
  }

  async function proposeEntry(input: unknown): Promise<EntryProposalResult> {
    const request = entryProposalRequestSchema.safeParse(input)
    if (!request.success) return { ok: false, error: "invalid_input" }
    const { kind, description } = request.data

    if (kind === "experience") {
      const result = await call(() => model.extractExperience(description))
      if (!result.ok) return { ok: false, error: "assist_unavailable" }
      const parsed = modelExperienceSchema.safeParse(result.output)
      const entry = parsed.success ? groundExperienceProposal(description, parsed.data, clock()) : null
      return entry ? { ok: true, value: { kind, entry } } : { ok: false, error: "nothing_found" }
    }

    const result = await call(() => model.extractEducation(description))
    if (!result.ok) return { ok: false, error: "assist_unavailable" }
    const parsed = modelEducationSchema.safeParse(result.output)
    const entry = parsed.success ? groundEducationProposal(description, parsed.data, clock()) : null
    return entry ? { ok: true, value: { kind, entry } } : { ok: false, error: "nothing_found" }
  }

  async function suggestSkills(input: unknown): Promise<SkillSuggestionResult> {
    const request = skillSuggestionRequestSchema.safeParse(input)
    if (!request.success) return { ok: false, error: "invalid_input" }
    const roles = request.data.roles.filter((role) => role !== "")

    const result = await call(() => model.suggestSkills({ ...request.data, roles }))
    if (!result.ok) return { ok: false, error: "assist_unavailable" }
    const parsed = modelSkillsSchema.safeParse(result.output)
    if (!parsed.success) return { ok: false, error: "nothing_found" }
    return { ok: true, value: cleanSkillSuggestions(parsed.data.skills, request.data.exclude) }
  }

  return { proposeEntry, suggestSkills }
}

export type EntryProposalService = ReturnType<typeof createEntryProposalService>
