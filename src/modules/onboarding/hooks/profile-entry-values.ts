import type {
  CertificationProposal,
  EducationProposal,
  ExperienceProposal,
  ProjectProposal,
  ProfileFacts,
} from "@/modules/professional-profile/@types"
import type {
  CertificationInput,
  EducationInput,
  ExperienceInput,
  LanguageInput,
  LinkInput,
  ProfessionalProfileInput,
  ProjectInput,
} from "@/modules/professional-profile/validators/profile"

export type ProfileFormValues = Required<ProfessionalProfileInput>

const EMPTY_PROFILE: ProfileFormValues = {
  headline: "",
  summary: "",
  experiences: [],
  education: [],
  skills: [],
  projects: [],
  languages: [],
  certifications: [],
  links: [],
}

export function withAllSections(values: ProfessionalProfileInput): ProfileFormValues {
  return {
    ...EMPTY_PROFILE,
    ...Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)),
  } as ProfileFormValues
}

export function toProfileInput(facts: ProfileFacts | null): ProfileFormValues {
  if (facts === null) return { ...EMPTY_PROFILE }
  return {
    headline: facts.headline ?? "",
    summary: facts.summary ?? "",
    experiences: facts.experiences.map((experience) => ({
      ...experience,
      location: experience.location ?? "",
      employmentType: experience.employmentType ?? "",
      endMonth: experience.endMonth ?? "",
      summary: experience.summary ?? "",
    })),
    education: facts.education.map((education) => ({
      ...education,
      fieldOfStudy: education.fieldOfStudy ?? "",
      startYear: education.startYear === null ? "" : String(education.startYear),
      endYear: education.endYear === null ? "" : String(education.endYear),
    })),
    skills: facts.skills.map((skill) => ({ ...skill })),
    projects: (facts.projects ?? []).map((project) => ({
      ...project,
      role: project.role ?? "",
      url: project.url ?? "",
      startMonth: project.startMonth ?? "",
      endMonth: project.endMonth ?? "",
      summary: project.summary ?? "",
      skills: [...project.skills],
    })),
    languages: (facts.languages ?? []).map((language) => ({ ...language, level: language.level ?? "" })),
    certifications: (facts.certifications ?? []).map((certification) => ({
      ...certification,
      issuer: certification.issuer ?? "",
      issueMonth: certification.issueMonth ?? "",
      expiryMonth: certification.expiryMonth ?? "",
      credentialUrl: certification.credentialUrl ?? "",
    })),
    links: (facts.links ?? []).map((link) => ({ url: link.url, origin: link.origin })),
  }
}

export function blankExperience(): ExperienceInput {
  return {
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
  }
}

export function blankEducation(): EducationInput {
  return {
    id: crypto.randomUUID(),
    institution: "",
    qualification: "",
    fieldOfStudy: "",
    startYear: "",
    endYear: "",
    origin: "manual",
  }
}

export function blankProject(): ProjectInput {
  return {
    id: crypto.randomUUID(),
    name: "",
    role: "",
    url: "",
    startMonth: "",
    endMonth: "",
    summary: "",
    skills: [],
    origin: "manual",
  }
}

export function blankCertification(): CertificationInput {
  return {
    id: crypto.randomUUID(),
    name: "",
    issuer: "",
    issueMonth: "",
    expiryMonth: "",
    credentialUrl: "",
    origin: "manual",
  }
}

export function blankLanguage(): LanguageInput {
  return { name: "", level: "", origin: "manual" }
}

export function blankLink(): LinkInput {
  return { url: "", origin: "manual" }
}

export function experienceFromProposal({ unknownFields, ...proposal }: ExperienceProposal): Partial<ExperienceInput> {
  const known = Object.fromEntries(
    Object.entries(proposal).filter(([field]) => !unknownFields.includes(field as never) || field === "current"),
  )
  return { ...known, origin: "ai_assisted" }
}

export function educationFromProposal({ unknownFields, ...proposal }: EducationProposal): Partial<EducationInput> {
  const known = Object.fromEntries(
    Object.entries(proposal).filter(([field]) => !unknownFields.includes(field as never)),
  )
  return { ...known, origin: "ai_assisted" }
}

export function projectFromProposal({ unknownFields, ...proposal }: ProjectProposal): Partial<ProjectInput> {
  const known = Object.fromEntries(
    Object.entries(proposal).filter(([field]) => !unknownFields.includes(field as never)),
  )
  return { ...known, origin: "ai_assisted" }
}

export function certificationFromProposal({
  unknownFields,
  ...proposal
}: CertificationProposal): Partial<CertificationInput> {
  const known = Object.fromEntries(
    Object.entries(proposal).filter(([field]) => !unknownFields.includes(field as never)),
  )
  return { ...known, origin: "ai_assisted" }
}
