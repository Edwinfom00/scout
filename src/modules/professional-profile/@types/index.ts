import type {
  ABOUT_PROPOSAL_FIELDS,
  CERTIFICATION_PROPOSAL_FIELDS,
  CV_IMPORT_ERRORS,
  CV_IMPORT_FAILURES,
  CV_IMPORT_SECTIONS,
  CV_IMPORT_STATUSES,
  CV_SECTION_STATES,
  EDUCATION_PROPOSAL_FIELDS,
  EMPLOYMENT_TYPES,
  ENTRY_PROPOSAL_ERRORS,
  EXPERIENCE_PROPOSAL_FIELDS,
  PROFILE_ENTRY_KINDS,
  FACT_ORIGINS,
  FACT_VERIFICATION_STATES,
  LANGUAGE_LEVELS,
  LANGUAGES_PROPOSAL_FIELDS,
  LINK_KINDS,
  PROFILE_ERRORS,
  PROFILE_ISSUES,
  PROJECT_PROPOSAL_FIELDS,
  SECTION_ENTRY_KINDS,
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

export type LinkKind = Member<typeof LINK_KINDS>

export type LanguageLevel = Member<typeof LANGUAGE_LEVELS>

export type ProjectFact = {
  id: string
  name: string
  role: string | null
  url: string | null
  startMonth: string | null
  endMonth: string | null
  summary: string | null
  skills: readonly string[]
  origin: FactOrigin
}

export type LanguageFact = {
  name: string
  level: LanguageLevel | null
  origin: FactOrigin
}

export type CertificationFact = {
  id: string
  name: string
  issuer: string | null
  issueMonth: string | null
  expiryMonth: string | null
  credentialUrl: string | null
  origin: FactOrigin
}

export type LinkFact = {
  kind: LinkKind
  url: string
  origin: FactOrigin
}

export type ProfileFacts = {
  headline: string | null
  summary: string | null
  experiences: readonly ExperienceFact[]
  education: readonly EducationFact[]
  skills: readonly SkillFact[]
  projects: readonly ProjectFact[]
  languages: readonly LanguageFact[]
  certifications: readonly CertificationFact[]
  links: readonly LinkFact[]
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
  projectCount: number
  languageCount: number
  certificationCount: number
  linkCount: number
}

export type ProfileChangeSink = (change: ProfileChange) => void | Promise<void>

export type ProfileEntryKind = Member<typeof PROFILE_ENTRY_KINDS>

export type ExperienceProposalField = Member<typeof EXPERIENCE_PROPOSAL_FIELDS>

export type EducationProposalField = Member<typeof EDUCATION_PROPOSAL_FIELDS>

export type SectionEntryKind = Member<typeof SECTION_ENTRY_KINDS>

export type ProjectProposalField = Member<typeof PROJECT_PROPOSAL_FIELDS>

export type CertificationProposalField = Member<typeof CERTIFICATION_PROPOSAL_FIELDS>

export type AboutProposalField = Member<typeof ABOUT_PROPOSAL_FIELDS>

export type LanguagesProposalField = Member<typeof LANGUAGES_PROPOSAL_FIELDS>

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

export type ProjectProposal = CvProjectItem & { unknownFields: readonly ProjectProposalField[] }

export type CertificationProposal = CvCertificationItem & { unknownFields: readonly CertificationProposalField[] }

export type AboutProposal = {
  headline: string
  summary: string
  unknownFields: readonly AboutProposalField[]
}

export type LanguagesProposal = {
  languages: readonly CvLanguageItem[]
  unknownFields: readonly LanguagesProposalField[]
}

export type EntryProposal =
  | { kind: "experience"; entry: ExperienceProposal }
  | { kind: "education"; entry: EducationProposal }
  | { kind: "project"; entry: ProjectProposal }
  | { kind: "certification"; entry: CertificationProposal }
  | { kind: "about"; entry: AboutProposal }
  | { kind: "languages"; entry: LanguagesProposal }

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

export type SectionModel = {
  extractAbout: (description: string) => Promise<unknown>
  extractCvSection: (section: "projects" | "certifications" | "languages", text: string) => Promise<unknown>
}

export type ProfileModel = {
  extractExperience: (description: string) => Promise<unknown>
  extractEducation: (description: string) => Promise<unknown>
  suggestSkills: (request: SkillSuggestionRequest) => Promise<unknown>
}

export type CvImportStatus = Member<typeof CV_IMPORT_STATUSES>

export type CvImportSection = Member<typeof CV_IMPORT_SECTIONS>

export type CvSectionState = Member<typeof CV_SECTION_STATES>

export type CvImportFailure = Member<typeof CV_IMPORT_FAILURES>

export type CvImportError = Member<typeof CV_IMPORT_ERRORS>

export type CvSectionProgress = { state: CvSectionState; count: number }

export type CvSectionsProgress = Record<CvImportSection, CvSectionProgress>

export type CvExperienceItem = Omit<ExperienceProposal, "unknownFields">

export type CvEducationItem = Omit<EducationProposal, "unknownFields">

export type CvProjectItem = {
  name: string
  role: string
  url: string
  startMonth: string
  endMonth: string
  summary: string
  skills: readonly string[]
}

export type CvLanguageItem = {
  name: string
  level: LanguageLevel | ""
}

export type CvCertificationItem = {
  name: string
  issuer: string
  issueMonth: string
  expiryMonth: string
  credentialUrl: string
}

export type CvLinkItem = {
  kind: LinkKind
  url: string
}

export type CvImportProposal = {
  headline: string
  summary: string
  experiences: readonly CvExperienceItem[]
  education: readonly CvEducationItem[]
  skills: readonly string[]
  projects: readonly CvProjectItem[]
  languages: readonly CvLanguageItem[]
  certifications: readonly CvCertificationItem[]
  links: readonly CvLinkItem[]
}

export type CvImportView = {
  id: string
  status: CvImportStatus
  fileName: string
  pageCount: number | null
  sections: CvSectionsProgress
  proposal: CvImportProposal | null
  failure: CvImportFailure | null
  startedAt: Date
}

export type CvImportStartResult = { ok: true; value: CvImportView } | { ok: false; error: CvImportError }

export type CvModel = {
  extract: (section: Exclude<CvImportSection, "links">, text: string) => Promise<unknown>
}
