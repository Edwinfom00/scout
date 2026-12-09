"use client"

import { useTranslations } from "next-intl"
import type { ProfileIssue } from "@/modules/professional-profile/@types"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

const TARGET_LIMITS = {
  headline: PROFILE_LIMITS.headline,
  summary: PROFILE_LIMITS.profileSummary,
  "sections.experiences": PROFILE_LIMITS.experiences,
  "sections.education": PROFILE_LIMITS.education,
  "sections.skills": PROFILE_LIMITS.skills,
  "sections.projects": PROFILE_LIMITS.projects,
  "sections.languages": PROFILE_LIMITS.languages,
  "sections.certifications": PROFILE_LIMITS.certifications,
  "sections.links": PROFILE_LIMITS.links,
  "experience.title": PROFILE_LIMITS.title,
  "experience.organization": PROFILE_LIMITS.organization,
  "experience.location": PROFILE_LIMITS.location,
  "experience.employmentType": null,
  "experience.startMonth": null,
  "experience.endMonth": null,
  "experience.summary": PROFILE_LIMITS.summary,
  "education.qualification": PROFILE_LIMITS.qualification,
  "education.institution": PROFILE_LIMITS.institution,
  "education.fieldOfStudy": PROFILE_LIMITS.fieldOfStudy,
  "education.startYear": null,
  "education.endYear": null,
  "project.name": PROFILE_LIMITS.projectName,
  "project.role": PROFILE_LIMITS.projectRole,
  "project.url": PROFILE_LIMITS.url,
  "project.startMonth": null,
  "project.endMonth": null,
  "project.summary": PROFILE_LIMITS.summary,
  "project.skills": PROFILE_LIMITS.projectSkills,
  "certification.name": PROFILE_LIMITS.certificationName,
  "certification.issuer": PROFILE_LIMITS.issuer,
  "certification.issueMonth": null,
  "certification.expiryMonth": null,
  "certification.credentialUrl": PROFILE_LIMITS.url,
  "skill.name": PROFILE_LIMITS.skill,
  "language.name": PROFILE_LIMITS.language,
  "link.url": PROFILE_LIMITS.url,
} as const satisfies Record<string, number | null>

export type IssueTarget = keyof typeof TARGET_LIMITS

const YEARS_AHEAD_ALLOWED: Partial<Record<IssueTarget, number>> = {
  "education.endYear": PROFILE_LIMITS.educationYearsAhead,
  "certification.expiryMonth": PROFILE_LIMITS.certificationYearsAhead,
}

export const ENTRY_ISSUE_ORDER = {
  experience: ["title", "organization", "startMonth", "endMonth", "employmentType", "location", "summary"],
  education: ["qualification", "institution", "fieldOfStudy", "startYear", "endYear"],
  project: ["name", "role", "startMonth", "endMonth", "url", "skills", "summary"],
  certification: ["name", "issuer", "issueMonth", "expiryMonth", "credentialUrl"],
} as const

export type IssueEntryKind = keyof typeof ENTRY_ISSUE_ORDER

export type EntryIssue<Kind extends IssueEntryKind = IssueEntryKind> = {
  field: (typeof ENTRY_ISSUE_ORDER)[Kind][number]
  code: string
}

type ErrorNode = { message?: unknown; root?: { message?: unknown } } | ErrorNode[] | undefined

export function issueCodeOf(node: unknown): string | null {
  const error = node as ErrorNode
  if (!error) return null
  if (Array.isArray(error)) {
    for (const item of error) {
      const code = issueCodeOf(item)
      if (code) return code
    }
    return null
  }
  if (typeof error.message === "string" && error.message !== "") return error.message
  if (typeof error.root?.message === "string" && error.root.message !== "") return error.root.message
  return null
}

export function entryIssuesOf<Kind extends IssueEntryKind>(kind: Kind, errors: unknown): EntryIssue<Kind>[] {
  if (!errors || typeof errors !== "object") return []
  const byField = errors as Record<string, unknown>
  return ENTRY_ISSUE_ORDER[kind].flatMap((field) => {
    const code = issueCodeOf(byField[field])
    return code ? [{ field, code }] : []
  })
}

export function useProfileIssueMessage() {
  const t = useTranslations("onboarding.profile")
  return (message: string | undefined | null, target?: IssueTarget) => {
    if (!message) return undefined
    const yearsAhead = target ? (YEARS_AHEAD_ALLOWED[target] ?? 0) : 0
    return t(`issues.${message as ProfileIssue}`, {
      field: target ? t(`issueFields.${target}`) : t("issueFields.default"),
      max: target ? (TARGET_LIMITS[target] ?? 0) : 0,
      unit: target?.endsWith("Year") ? "year" : "month",
      earliest: PROFILE_LIMITS.earliestYear,
      latest: new Date().getUTCFullYear() + yearsAhead,
    })
  }
}

export function useEntryIssueMessage() {
  const issueMessage = useProfileIssueMessage()
  return (kind: IssueEntryKind, errors: unknown) => {
    const [first] = entryIssuesOf(kind, errors)
    if (first) return issueMessage(first.code, `${kind}.${first.field}` as IssueTarget) ?? null
    const code = issueCodeOf(errors)
    return code ? (issueMessage(code) ?? null) : null
  }
}
