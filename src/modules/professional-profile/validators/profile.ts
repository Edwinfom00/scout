import { z } from "zod"
import type { ProfileFacts, ProfileIssue, ProfileIssues } from "@/modules/professional-profile/@types"
import {
  EMPLOYMENT_TYPES,
  FACT_ORIGINS,
  LANGUAGE_LEVELS,
  PROFILE_ISSUES,
  PROFILE_LIMITS,
  PROFILE_SECTIONS,
} from "@/modules/professional-profile/constants/profile"
import { isMonth, monthOf, yearOfMonth } from "@/modules/professional-profile/validators/profile-dates"
import {
  linkKindOf,
  normalizeProfileUrl,
  urlComparisonKey,
} from "@/modules/professional-profile/validators/profile-links"

function issue(code: ProfileIssue) {
  return { message: code }
}

function collapseSpaces(value: string) {
  return value.normalize("NFC").replace(/\s+/g, " ").trim()
}

function tidyParagraphs(value: string) {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function requiredText(max: number) {
  return z
    .string(issue("required"))
    .transform(collapseSpaces)
    .pipe(z.string().min(1, issue("required")).max(max, issue("text_too_long")))
}

function optionalText(max: number) {
  return z
    .string(issue("required"))
    .transform(collapseSpaces)
    .pipe(z.string().max(max, issue("text_too_long")))
    .transform((value) => (value === "" ? null : value))
}

function optionalParagraphs(max: number) {
  return z
    .string(issue("required"))
    .transform(tidyParagraphs)
    .pipe(z.string().max(max, issue("text_too_long")))
    .transform((value) => (value === "" ? null : value))
}

const requiredMonth = z
  .string(issue("invalid_month"))
  .trim()
  .refine(isMonth, issue("invalid_month"))

const optionalMonth = z
  .string(issue("invalid_month"))
  .trim()
  .refine((value) => value === "" || isMonth(value), issue("invalid_month"))
  .transform((value) => (value === "" ? null : value))

const optionalYear = z
  .string(issue("invalid_year"))
  .trim()
  .refine((value) => value === "" || /^\d{4}$/.test(value), issue("invalid_year"))
  .transform((value) => (value === "" ? null : Number(value)))

const origin = z.enum(FACT_ORIGINS, issue("required"))

function isProfileUrl(value: string) {
  return value.length <= PROFILE_LIMITS.url && normalizeProfileUrl(value) !== null
}

const optionalUrl = z
  .string(issue("invalid_url"))
  .transform((value) => value.trim())
  .refine((value) => value === "" || isProfileUrl(value), issue("invalid_url"))
  .transform((value) => (value === "" ? null : normalizeProfileUrl(value)))

const requiredUrl = z
  .string(issue("required"))
  .transform((value) => value.trim())
  .pipe(z.string().min(1, issue("required")))
  .refine(isProfileUrl, issue("invalid_url"))
  .transform((value) => normalizeProfileUrl(value) ?? value)

const experienceSchema = z
  .object({
    id: z.uuid(issue("required")),
    title: requiredText(PROFILE_LIMITS.title),
    organization: requiredText(PROFILE_LIMITS.organization),
    location: optionalText(PROFILE_LIMITS.location),
    employmentType: z
      .union([z.literal(""), z.enum(EMPLOYMENT_TYPES)], issue("unknown_employment_type"))
      .transform((value) => (value === "" ? null : value)),
    startMonth: requiredMonth,
    endMonth: optionalMonth,
    current: z.boolean(issue("required")),
    summary: optionalParagraphs(PROFILE_LIMITS.summary),
    origin,
  })
  .strict()
  .transform((experience) => (experience.current ? { ...experience, endMonth: null } : experience))

const educationSchema = z
  .object({
    id: z.uuid(issue("required")),
    institution: requiredText(PROFILE_LIMITS.institution),
    qualification: requiredText(PROFILE_LIMITS.qualification),
    fieldOfStudy: optionalText(PROFILE_LIMITS.fieldOfStudy),
    startYear: optionalYear,
    endYear: optionalYear,
    origin,
  })
  .strict()

const skillSchema = z
  .object({
    name: requiredText(PROFILE_LIMITS.skill),
    origin,
  })
  .strict()

const projectSchema = z
  .object({
    id: z.uuid(issue("required")),
    name: requiredText(PROFILE_LIMITS.projectName),
    role: optionalText(PROFILE_LIMITS.projectRole),
    url: optionalUrl,
    startMonth: optionalMonth,
    endMonth: optionalMonth,
    summary: optionalParagraphs(PROFILE_LIMITS.summary),
    skills: z.array(requiredText(PROFILE_LIMITS.skill)).max(PROFILE_LIMITS.projectSkills, issue("too_many_entries")),
    origin,
  })
  .strict()

const languageSchema = z
  .object({
    name: requiredText(PROFILE_LIMITS.language),
    level: z
      .union([z.literal(""), z.enum(LANGUAGE_LEVELS)], issue("required"))
      .transform((value) => (value === "" ? null : value)),
    origin,
  })
  .strict()

const certificationSchema = z
  .object({
    id: z.uuid(issue("required")),
    name: requiredText(PROFILE_LIMITS.certificationName),
    issuer: optionalText(PROFILE_LIMITS.issuer),
    issueMonth: optionalMonth,
    expiryMonth: optionalMonth,
    credentialUrl: optionalUrl,
    origin,
  })
  .strict()

const linkSchema = z
  .object({
    url: requiredUrl,
    origin,
  })
  .strict()
  .transform((link) => ({ kind: linkKindOf(link.url), url: link.url, origin: link.origin }))

function foldForComparison(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase("en")
}

type Issue = { path: (string | number)[]; code: ProfileIssue }

type ExperienceFact = ProfileFacts["experiences"][number]

type EducationFact = ProfileFacts["education"][number]

type ProjectFact = ProfileFacts["projects"][number]

type CertificationFact = ProfileFacts["certifications"][number]

function monthIssues(field: string, month: string | null, currentMonth: string): Issue[] {
  if (month === null) return []
  if (yearOfMonth(month) < PROFILE_LIMITS.earliestYear) return [{ path: [field], code: "date_too_early" }]
  if (month > currentMonth) return [{ path: [field], code: "date_in_future" }]
  return []
}

function projectEntryIssues(project: ProjectFact, currentMonth: string): Issue[] {
  const issues = monthIssues("startMonth", project.startMonth, currentMonth)
  if (project.endMonth === null) return issues
  if (project.startMonth !== null && project.endMonth < project.startMonth) {
    return [...issues, { path: ["endMonth"], code: "end_before_start" }]
  }
  return [...issues, ...monthIssues("endMonth", project.endMonth, currentMonth)]
}

function certificationEntryIssues(certification: CertificationFact, currentMonth: string): Issue[] {
  const issues = monthIssues("issueMonth", certification.issueMonth, currentMonth)
  const { expiryMonth, issueMonth } = certification
  if (expiryMonth === null) return issues
  const latestYear = yearOfMonth(currentMonth) + PROFILE_LIMITS.certificationYearsAhead
  if (yearOfMonth(expiryMonth) < PROFILE_LIMITS.earliestYear) return [...issues, { path: ["expiryMonth"], code: "date_too_early" }]
  if (yearOfMonth(expiryMonth) > latestYear) return [...issues, { path: ["expiryMonth"], code: "date_too_late" }]
  if (issueMonth !== null && expiryMonth < issueMonth) return [...issues, { path: ["expiryMonth"], code: "end_before_start" }]
  return issues
}

function experienceEntryIssues(experience: ExperienceFact, currentMonth: string): Issue[] {
  const issues: Issue[] = []
  const at = (field: string, code: ProfileIssue) => issues.push({ path: [field], code })

  if (yearOfMonth(experience.startMonth) < PROFILE_LIMITS.earliestYear) at("startMonth", "date_too_early")
  else if (experience.startMonth > currentMonth) at("startMonth", "date_in_future")

  if (!experience.current && experience.endMonth === null) at("endMonth", "end_required")
  if (experience.endMonth !== null) {
    if (experience.endMonth < experience.startMonth) at("endMonth", "end_before_start")
    else if (experience.endMonth > currentMonth) at("endMonth", "date_in_future")
  }
  return issues
}

function educationEntryIssues(education: EducationFact, currentYear: number): Issue[] {
  const issues: Issue[] = []
  const at = (field: string, code: ProfileIssue) => issues.push({ path: [field], code })
  const latestYear = currentYear + PROFILE_LIMITS.educationYearsAhead

  if (education.startYear !== null) {
    if (education.startYear < PROFILE_LIMITS.earliestYear) at("startYear", "date_too_early")
    else if (education.startYear > currentYear) at("startYear", "date_in_future")
  }
  if (education.endYear !== null) {
    if (education.endYear < PROFILE_LIMITS.earliestYear) at("endYear", "date_too_early")
    else if (education.endYear > latestYear) at("endYear", "date_too_late")
    else if (education.startYear !== null && education.endYear < education.startYear) {
      at("endYear", "end_before_start")
    }
  }
  return issues
}

function within(section: string, index: number, issues: Issue[]): Issue[] {
  return issues.map(({ path, code }) => ({ path: [section, index, ...path], code }))
}

function duplicateIssues<T>(entries: readonly T[], keyOf: (entry: T) => string, path: (index: number) => Issue["path"], code: ProfileIssue) {
  const issues: Issue[] = []
  const seen = new Set<string>()
  entries.forEach((entry, index) => {
    const key = keyOf(entry)
    if (seen.has(key)) issues.push({ path: path(index), code })
    seen.add(key)
  })
  return issues
}

export function profileConsistencyIssues(facts: ProfileFacts, now: Date): Issue[] {
  const currentMonth = monthOf(now)
  const currentYear = now.getUTCFullYear()
  const history: Issue[] =
    facts.experiences.length + facts.education.length === 0
      ? [{ path: ["experiences"], code: "history_required" }]
      : []

  return [
    ...history,
    ...facts.experiences.flatMap((experience, index) =>
      within("experiences", index, experienceEntryIssues(experience, currentMonth)),
    ),
    ...duplicateIssues(
      facts.experiences,
      (experience) => [experience.title, experience.organization, experience.startMonth].map(foldForComparison).join("|"),
      (index) => ["experiences", index, "title"],
      "duplicate_entry",
    ),
    ...facts.education.flatMap((education, index) =>
      within("education", index, educationEntryIssues(education, currentYear)),
    ),
    ...duplicateIssues(
      facts.education,
      (education) => [education.institution, education.qualification].map(foldForComparison).join("|"),
      (index) => ["education", index, "institution"],
      "duplicate_entry",
    ),
    ...duplicateIssues(
      facts.skills,
      (skill) => foldForComparison(skill.name),
      (index) => ["skills", index, "name"],
      "duplicate_skill",
    ),
    ...facts.projects.flatMap((project, index) =>
      within("projects", index, projectEntryIssues(project, currentMonth)),
    ),
    ...duplicateIssues(
      facts.projects,
      (project) => foldForComparison(project.name),
      (index) => ["projects", index, "name"],
      "duplicate_entry",
    ),
    ...duplicateIssues(
      facts.languages,
      (language) => foldForComparison(language.name),
      (index) => ["languages", index, "name"],
      "duplicate_entry",
    ),
    ...facts.certifications.flatMap((certification, index) =>
      within("certifications", index, certificationEntryIssues(certification, currentMonth)),
    ),
    ...duplicateIssues(
      facts.certifications,
      (certification) => [certification.name, certification.issuer ?? ""].map(foldForComparison).join("|"),
      (index) => ["certifications", index, "name"],
      "duplicate_entry",
    ),
    ...duplicateIssues(
      facts.links,
      (link) => urlComparisonKey(link.url),
      (index) => ["links", index, "url"],
      "duplicate_entry",
    ),
  ]
}

export function createExperienceEntrySchema(clock: () => Date = () => new Date()) {
  return experienceSchema.superRefine((experience, context) => {
    for (const { path, code } of experienceEntryIssues(experience, monthOf(clock()))) {
      context.addIssue({ code: "custom", path, message: code })
    }
  })
}

export function createEducationEntrySchema(clock: () => Date = () => new Date()) {
  return educationSchema.superRefine((education, context) => {
    for (const { path, code } of educationEntryIssues(education, clock().getUTCFullYear())) {
      context.addIssue({ code: "custom", path, message: code })
    }
  })
}

export function createProjectEntrySchema(clock: () => Date = () => new Date()) {
  return projectSchema.superRefine((project, context) => {
    for (const { path, code } of projectEntryIssues(project, monthOf(clock()))) {
      context.addIssue({ code: "custom", path, message: code })
    }
  })
}

export function createCertificationEntrySchema(clock: () => Date = () => new Date()) {
  return certificationSchema.superRefine((certification, context) => {
    for (const { path, code } of certificationEntryIssues(certification, monthOf(clock()))) {
      context.addIssue({ code: "custom", path, message: code })
    }
  })
}

export function createProfessionalProfileSchema(clock: () => Date = () => new Date()) {
  return z
    .object({
      headline: optionalText(PROFILE_LIMITS.headline),
      summary: optionalParagraphs(PROFILE_LIMITS.profileSummary).default(null),
      experiences: z.array(experienceSchema).max(PROFILE_LIMITS.experiences, issue("too_many_entries")),
      education: z.array(educationSchema).max(PROFILE_LIMITS.education, issue("too_many_entries")),
      skills: z.array(skillSchema).max(PROFILE_LIMITS.skills, issue("too_many_entries")),
      projects: z.array(projectSchema).max(PROFILE_LIMITS.projects, issue("too_many_entries")).default([]),
      languages: z.array(languageSchema).max(PROFILE_LIMITS.languages, issue("too_many_entries")).default([]),
      certifications: z
        .array(certificationSchema)
        .max(PROFILE_LIMITS.certifications, issue("too_many_entries"))
        .default([]),
      links: z.array(linkSchema).max(PROFILE_LIMITS.links, issue("too_many_entries")).default([]),
    })
    .strict()
    .superRefine((facts, context) => {
      for (const { path, code } of profileConsistencyIssues(facts, clock())) {
        context.addIssue({ code: "custom", path, message: code })
      }
    })
}

export const professionalProfileSchema = createProfessionalProfileSchema()

export type ProfessionalProfileInput = z.input<typeof professionalProfileSchema>

export type ProfessionalProfileValues = z.output<typeof professionalProfileSchema>

export type ExperienceInput = ProfessionalProfileInput["experiences"][number]

export type EducationInput = ProfessionalProfileInput["education"][number]

export type SkillInput = ProfessionalProfileInput["skills"][number]

export type ProjectInput = NonNullable<ProfessionalProfileInput["projects"]>[number]

export type LanguageInput = NonNullable<ProfessionalProfileInput["languages"]>[number]

export type CertificationInput = NonNullable<ProfessionalProfileInput["certifications"]>[number]

export type LinkInput = NonNullable<ProfessionalProfileInput["links"]>[number]

export const projectEntrySchema = createProjectEntrySchema()

export const certificationEntrySchema = createCertificationEntrySchema()

export const experienceEntrySchema = createExperienceEntrySchema()

export const educationEntrySchema = createEducationEntrySchema()

function isProfileIssue(value: unknown): value is ProfileIssue {
  return (PROFILE_ISSUES as readonly unknown[]).includes(value)
}

function isProfileSection(value: unknown) {
  return (PROFILE_SECTIONS as readonly unknown[]).includes(value)
}

export function toProfileIssues(error: z.ZodError): ProfileIssues {
  const issues: ProfileIssues = {}
  for (const { path, message } of error.issues) {
    if (!isProfileSection(path[0]) || !isProfileIssue(message)) continue
    const key = path.map(String).join(".")
    issues[key] ??= message
  }
  return issues
}
