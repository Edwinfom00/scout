import type {
  EDUCATION_PROPOSAL_FIELDS,
  EMPLOYMENT_TYPES,
  ENTRY_PROPOSAL_ERRORS,
  EXPERIENCE_PROPOSAL_FIELDS,
  PROFILE_ENTRY_KINDS,
  FACT_ORIGINS,
  FACT_VERIFICATION_STATES,
  PROFILE_ERRORS,
  PROFILE_ISSUES,
  SKILL_BASES,
  SKILL_KINDS,
} from "@/modules/professional-profile/constants/profile"

type Member<T extends readonly unknown[]> = T[number]

export type EmploymentType = Member<typeof EMPLOYMENT_TYPES>

export type FactOrigin = Member<typeof FACT_ORIGINS>

export type FactVerificationState = Member<typeof FACT_VERIFICATION_STATES>

export type ProfileIssue = Member<typeof PROFILE_ISSUES>

export type ProfileError = Member<typeof PROFILE_ERRORS>

export type ProfileIssues = Record<string, ProfileIssue>

export type ProfileFailure =
  | { ok: false; error: "invalid_input"; issues: ProfileIssues }
  | { ok: false; error: Exclude<ProfileError, "invalid_input"> }

export type ProfileResult<T> = { ok: true; value: T } | ProfileFailure

export type ExperienceFact = {
  id: string
  title: string
  organization: string
  location: string | null
  employmentType: EmploymentType | null
  startMonth: string
  endMonth: string | null
  current: boolean
  summary: string | null
  origin: FactOrigin
}

export type EducationFact = {
  id: string
  institution: string
  qualification: string
  fieldOfStudy: string | null
  startYear: number | null
  endYear: number | null
  origin: FactOrigin
}

export type SkillFact = {
  name: string
  origin: FactOrigin
}

export type ProfileFacts = {
  headline: string | null
  experiences: readonly ExperienceFact[]
  education: readonly EducationFact[]
  skills: readonly SkillFact[]
}

export type ProfileSubject = {
  userId: string
  sessionId: string | null
}

export type NewProfileVersion = {
  userId: string
  version: number
  facts: ProfileFacts
  verification: FactVerificationState
  contentHash: string
  sessionId: string | null
}

export type ProfileVersionRecord = NewProfileVersion & {
  id: string
  sequence: number
  createdAt: Date
}

export type ProfileStatus =
  | { state: "not_confirmed"; current: null }
  | { state: "confirmed"; current: ProfileVersionRecord }

export type ProfileChange = {
  type: "professional_profile.confirmed"
  userId: string
  profileVersionId: string
  version: number
  experienceCount: number
  educationCount: number
  skillCount: number
}

export type ProfileChangeSink = (change: ProfileChange) => void | Promise<void>

export type ProfileEntryKind = Member<typeof PROFILE_ENTRY_KINDS>

export type ExperienceProposalField = Member<typeof EXPERIENCE_PROPOSAL_FIELDS>

export type EducationProposalField = Member<typeof EDUCATION_PROPOSAL_FIELDS>

export type EntryProposalError = Member<typeof ENTRY_PROPOSAL_ERRORS>

export type ExperienceProposal = {
  title: string
  organization: string
  location: string
  employmentType: EmploymentType | ""
  startMonth: string
  endMonth: string
  current: boolean
  summary: string
  unknownFields: readonly ExperienceProposalField[]
}

export type EducationProposal = {
  qualification: string
  institution: string
  fieldOfStudy: string
  startYear: string
  endYear: string
  unknownFields: readonly EducationProposalField[]
}

export type EntryProposal =
  | { kind: "experience"; entry: ExperienceProposal }
  | { kind: "education"; entry: EducationProposal }

export type EntryProposalResult = { ok: true; value: EntryProposal } | { ok: false; error: EntryProposalError }

export type SkillKind = Member<typeof SKILL_KINDS>

export type SkillBasis = Member<typeof SKILL_BASES>

export type SkillSuggestion = {
  name: string
  kind: SkillKind
  basis: SkillBasis
  reason: string | null
}

export type SkillSuggestionResult =
  | { ok: true; value: readonly SkillSuggestion[] }
  | { ok: false; error: EntryProposalError }

export type SkillContextRole = { title: string; summary: string }

export type SkillContextEducation = { qualification: string; fieldOfStudy: string }

export type SkillSuggestionRequest = {
  query: string
  headline: string
  roles: readonly SkillContextRole[]
  education: readonly SkillContextEducation[]
  exclude: readonly string[]
}

export type ProfileModel = {
  extractExperience: (description: string) => Promise<unknown>
  extractEducation: (description: string) => Promise<unknown>
  suggestSkills: (request: SkillSuggestionRequest) => Promise<unknown>
}
