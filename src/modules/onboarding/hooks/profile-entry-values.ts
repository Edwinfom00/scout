import type {
  EducationProposal,
  ExperienceProposal,
  ProfileFacts,
} from "@/modules/professional-profile/@types"
import type {
  EducationInput,
  ExperienceInput,
  ProfessionalProfileInput,
} from "@/modules/professional-profile/validators/profile"

export function toProfileInput(facts: ProfileFacts | null): ProfessionalProfileInput {
  if (facts === null) return { headline: "", experiences: [], education: [], skills: [] }
  return {
    headline: facts.headline ?? "",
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
