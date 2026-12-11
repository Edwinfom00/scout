import { z } from "zod"
import type { ObjectivesSuggestion, SeniorityLevel } from "@/modules/targeting/@types"
import {
  CAREER_OBJECTIVES_LIMITS,
  OBJECTIVES_ASSIST_LIMITS,
  SENIORITY_LEVELS,
} from "@/modules/targeting/constants/objectives"
import { cleanTerm, foldTerm, uniqueTerms } from "@/modules/targeting/validators/term-text"

const ASSIST = OBJECTIVES_ASSIST_LIMITS

function bounded(max: number) {
  return z.string().transform(cleanTerm).pipe(z.string().max(max))
}

function boundedList(maxItems: number, maxLength: number) {
  return z.array(bounded(maxLength)).max(maxItems)
}

export const objectivesAssistRequestSchema = z
  .object({
    headline: bounded(ASSIST.headline),
    roles: z
      .array(
        z
          .object({
            title: bounded(CAREER_OBJECTIVES_LIMITS.roleTitle),
            summary: z.string().max(ASSIST.summary * 4).transform((value) => value.trim().slice(0, ASSIST.summary)),
            current: z.boolean(),
          })
          .strict(),
      )
      .max(ASSIST.profileRoles),
    skills: boundedList(ASSIST.profileSkills, CAREER_OBJECTIVES_LIMITS.term),
    education: boundedList(ASSIST.profileRoles, ASSIST.headline),
    language: z.enum(["en", "fr"]),
    exclude: z
      .object({
        titles: boundedList(CAREER_OBJECTIVES_LIMITS.roles * 9, CAREER_OBJECTIVES_LIMITS.roleTitle),
        industries: boundedList(CAREER_OBJECTIVES_LIMITS.industries + CAREER_OBJECTIVES_LIMITS.excludedIndustries, CAREER_OBJECTIVES_LIMITS.term),
        skills: boundedList(CAREER_OBJECTIVES_LIMITS.skills, CAREER_OBJECTIVES_LIMITS.term),
      })
      .strict(),
  })
  .strict()
  .refine((request) => request.roles.length > 0 || request.skills.length > 0 || request.headline !== "")

export const modelObjectivesSchema = z.object({
  roles: z.array(
    z.object({
      title: z.string(),
      alternativeTitles: z.array(z.string()),
      seniority: z.array(z.string()),
      reason: z.string().nullable(),
    }),
  ),
  industries: z.array(z.string()),
  skills: z.array(z.string()),
})

function isSeniority(value: string): value is SeniorityLevel {
  return (SENIORITY_LEVELS as readonly string[]).includes(value)
}

function usable(values: readonly string[], maxLength: number, excluded: ReadonlySet<string>) {
  return uniqueTerms(values.map(cleanTerm).filter((value) => value.length > 0 && value.length <= maxLength)).filter(
    (value) => !excluded.has(foldTerm(value)),
  )
}

export function groundObjectivesSuggestion(
  output: unknown,
  request: z.output<typeof objectivesAssistRequestSchema>,
): ObjectivesSuggestion | null {
  const parsed = modelObjectivesSchema.safeParse(output)
  if (!parsed.success) return null
  const excludedTitles = new Set(request.exclude.titles.map(foldTerm))
  const excludedIndustries = new Set(request.exclude.industries.map(foldTerm))
  const excludedSkills = new Set(request.exclude.skills.map(foldTerm))
  const profileSkills = new Map(request.skills.map((skill) => [foldTerm(skill), skill]))
  const titleLimit = CAREER_OBJECTIVES_LIMITS.roleTitle
  const seenTitles = new Set<string>()

  const roles = parsed.data.roles.flatMap((role) => {
    const title = cleanTerm(role.title)
    const key = foldTerm(title)
    if (title === "" || title.length > titleLimit || excludedTitles.has(key) || seenTitles.has(key)) return []
    const seniority = SENIORITY_LEVELS.filter((level) => role.seniority.some((value) => isSeniority(value) && value === level))
    if (seniority.length === 0) return []
    seenTitles.add(key)
    const reason = role.reason === null ? null : cleanTerm(role.reason).slice(0, ASSIST.reason) || null
    return [
      {
        title,
        alternativeTitles: usable(role.alternativeTitles, titleLimit, new Set([key])).slice(
          0,
          CAREER_OBJECTIVES_LIMITS.alternativeTitles,
        ),
        seniority,
        reason,
      },
    ]
  })

  const skills = usable(parsed.data.skills, CAREER_OBJECTIVES_LIMITS.term, excludedSkills)
    .map((skill) => profileSkills.get(foldTerm(skill)))
    .filter((skill): skill is string => skill !== undefined)

  return {
    roles: roles.slice(0, ASSIST.roles),
    industries: usable(parsed.data.industries, CAREER_OBJECTIVES_LIMITS.term, excludedIndustries).slice(0, ASSIST.industries),
    skills: skills.slice(0, ASSIST.skills),
  }
}
