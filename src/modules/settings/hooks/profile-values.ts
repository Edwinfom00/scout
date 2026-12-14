import type { ProfileFacts } from "@/modules/professional-profile/@types"
import type {
  CertificationInput,
  EducationInput,
  ExperienceInput,
  ProfessionalProfileInput,
  ProjectInput,
} from "@/modules/professional-profile/validators/profile"

export type ProfileValues = Required<ProfessionalProfileInput>

export type ProfileEntrySection = "experiences" | "education" | "projects" | "certifications"

export type ProfileEntryValues = {
  experiences: ExperienceInput
  education: EducationInput
  projects: ProjectInput
  certifications: CertificationInput
}

const blank = (value: string | null | undefined) => value ?? ""

const blankYear = (value: number | null) => (value === null ? "" : String(value))

export function toProfileValues(facts: ProfileFacts | null): ProfileValues {
  return {
    headline: blank(facts?.headline),
    summary: blank(facts?.summary),
    experiences: (facts?.experiences ?? []).map((experience) => ({
      ...experience,
      location: blank(experience.location),
      employmentType: experience.employmentType ?? "",
      endMonth: blank(experience.endMonth),
      summary: blank(experience.summary),
    })),
    education: (facts?.education ?? []).map((education) => ({
      ...education,
      fieldOfStudy: blank(education.fieldOfStudy),
      startYear: blankYear(education.startYear),
      endYear: blankYear(education.endYear),
    })),
    skills: (facts?.skills ?? []).map((skill) => ({ ...skill })),
    projects: (facts?.projects ?? []).map((project) => ({
      ...project,
      role: blank(project.role),
      url: blank(project.url),
      startMonth: blank(project.startMonth),
      endMonth: blank(project.endMonth),
      summary: blank(project.summary),
      skills: [...project.skills],
    })),
    languages: (facts?.languages ?? []).map((language) => ({ ...language, level: language.level ?? "" })),
    certifications: (facts?.certifications ?? []).map((certification) => ({
      ...certification,
      issuer: blank(certification.issuer),
      issueMonth: blank(certification.issueMonth),
      expiryMonth: blank(certification.expiryMonth),
      credentialUrl: blank(certification.credentialUrl),
    })),
    links: (facts?.links ?? []).map((link) => ({ url: link.url, origin: link.origin })),
  }
}

export const BLANK_ENTRIES: { [Section in ProfileEntrySection]: () => ProfileEntryValues[Section] } = {
  experiences: () => ({
    id: crypto.randomUUID(),
    title: "",
    organization: "",
    location: "",
    employmentType: "",
    startMonth: "",
    endMonth: "",
    current: false,
    summary: "",
    origin: "manual",
  }),
  education: () => ({
    id: crypto.randomUUID(),
    institution: "",
    qualification: "",
    fieldOfStudy: "",
    startYear: "",
    endYear: "",
    origin: "manual",
  }),
  projects: () => ({
    id: crypto.randomUUID(),
    name: "",
    role: "",
    url: "",
    startMonth: "",
    endMonth: "",
    summary: "",
    skills: [],
    origin: "manual",
  }),
  certifications: () => ({
    id: crypto.randomUUID(),
    name: "",
    issuer: "",
    issueMonth: "",
    expiryMonth: "",
    credentialUrl: "",
    origin: "manual",
  }),
}

export function upsertEntry<T>(items: readonly T[], value: T, index: number | null): T[] {
  if (index === null || index >= items.length) return [...items, value]
  return items.map((item, position) => (position === index ? value : item))
}

export function removeEntry<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, position) => position !== index)
}

export function entryIssues(issues: Readonly<Record<string, string>>, section: string, index: number) {
  const prefix = `${section}.${index}.`
  return Object.entries(issues).flatMap(([path, code]) =>
    path.startsWith(prefix) ? [{ field: path.slice(prefix.length), code }] : [],
  )
}

export function sectionIssues(issues: Readonly<Record<string, string>>, section: string) {
  return Object.entries(issues).flatMap(([path, code]) =>
    path === section || path.startsWith(`${section}.`) ? [{ field: path, code }] : [],
  )
}
