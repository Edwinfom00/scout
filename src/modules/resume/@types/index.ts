import type {
  RESUME_ASSISTANCE_MODES,
  RESUME_CLAIM_REJECTIONS,
  RESUME_ERRORS,
  RESUME_GENERATION_FAILURES,
  RESUME_GENERATION_STATUSES,
  RESUME_KINDS,
  RESUME_LANGUAGES,
  RESUME_ORIGINS,
  RESUME_RENDER_FAILURES,
  RESUME_RENDER_STATUSES,
  RESUME_STAGES,
  RESUME_TEXT_ORIGINS,
} from "@/modules/resume/constants/resume"
import type { RESUME_SECTIONS, RESUME_TEMPLATE_KEYS } from "@/modules/resume/constants/templates"

type Member<T extends readonly unknown[]> = T[number]

export type ResumeKind = Member<typeof RESUME_KINDS>

export type ResumeLanguage = Member<typeof RESUME_LANGUAGES>

export type ResumeAssistance = Member<typeof RESUME_ASSISTANCE_MODES>

export type ResumeOrigin = Member<typeof RESUME_ORIGINS>

export type ResumeTextOrigin = Member<typeof RESUME_TEXT_ORIGINS>

export type ResumeGenerationStatus = Member<typeof RESUME_GENERATION_STATUSES>

export type ResumeRenderStatus = Member<typeof RESUME_RENDER_STATUSES>

export type ResumeGenerationFailure = Member<typeof RESUME_GENERATION_FAILURES>

export type ResumeRenderFailure = Member<typeof RESUME_RENDER_FAILURES>

export type ResumeError = Member<typeof RESUME_ERRORS>

export type ResumeClaimRejection = Member<typeof RESUME_CLAIM_REJECTIONS>

export type ResumeStage = Member<typeof RESUME_STAGES>

export type ResumeSection = Member<typeof RESUME_SECTIONS>

export type ResumeTemplateKey = Member<typeof RESUME_TEMPLATE_KEYS>

export type ResumeTemplateRef = { key: ResumeTemplateKey; version: number }

export type ResumeRgb = readonly [number, number, number]

export type ResumeTemplateDesign = {
  page: { marginTop: number; marginBottom: number; marginLeft: number; marginRight: number }
  lineHeight: number
  firstLineAscent: number
  colors: { text: ResumeRgb; muted: ResumeRgb; accent: ResumeRgb }
  type: {
    name: number
    headline: number
    contact: number
    heading: number
    title: number
    minorTitle: number
    body: number
  }
  spacing: {
    headline: number
    contact: number
    section: number
    afterHeading: number
    subtitle: number
    meta: number
    role: number
    firstItem: number
    projectFirstItem: number
    item: number
    group: number
    entry: number
    minorEntry: number
  }
  heading: { uppercase: boolean; rule: { offset: number; width: number; overshoot: number } | null }
  bullet: { markerOffset: number; textIndent: number }
  dates: { style: "numeric" | "short_month"; rightInset: number; gap: number }
  contactSeparator: string
  links: "header" | "section"
}

export type ResumeFactRef = string

export type ResumeText = {
  text: string
  ref: ResumeFactRef
  origin: ResumeTextOrigin
}

export type ResumeExperienceItem = {
  ref: ResumeFactRef
  title: string
  organization: string
  location: string | null
  employmentType: string | null
  startMonth: string
  endMonth: string | null
  current: boolean
  description: ResumeText | null
  bullets: readonly ResumeText[]
}

export type ResumeEducationItem = {
  ref: ResumeFactRef
  institution: string
  qualification: string
  fieldOfStudy: string | null
  startYear: number | null
  endYear: number | null
}

export type ResumeProjectItem = {
  ref: ResumeFactRef
  name: string
  role: string | null
  url: string | null
  startMonth: string | null
  endMonth: string | null
  description: ResumeText | null
  skills: readonly string[]
}

export type ResumeCertificationItem = {
  ref: ResumeFactRef
  name: string
  issuer: string | null
  issueMonth: string | null
  expiryMonth: string | null
  credentialUrl: string | null
}

export type ResumeSkillItem = { ref: ResumeFactRef; name: string }

export type ResumeLanguageItem = { ref: ResumeFactRef; name: string; level: string | null }

export type ResumeLinkItem = { ref: ResumeFactRef; kind: string; url: string }

export type ResumeContent = {
  kind: ResumeKind
  language: ResumeLanguage
  template: ResumeTemplateRef
  holderName: string | null
  headline: ResumeText | null
  summary: ResumeText | null
  experiences: readonly ResumeExperienceItem[]
  education: readonly ResumeEducationItem[]
  projects: readonly ResumeProjectItem[]
  certifications: readonly ResumeCertificationItem[]
  skills: readonly ResumeSkillItem[]
  languages: readonly ResumeLanguageItem[]
  links: readonly ResumeLinkItem[]
}

export type ResumeSubject = {
  userId: string
  sessionId: string | null
  holderName: string | null
}

export type ResumeProfileSnapshot = {
  id: string
  version: number
  contentHash: string
  facts: ResumeProfileFacts
}

export type ResumeProfileFacts = {
  headline: string | null
  summary: string | null
  experiences: readonly {
    id: string
    title: string
    organization: string
    location: string | null
    employmentType: string | null
    startMonth: string
    endMonth: string | null
    current: boolean
    summary: string | null
  }[]
  education: readonly {
    id: string
    institution: string
    qualification: string
    fieldOfStudy: string | null
    startYear: number | null
    endYear: number | null
  }[]
  skills: readonly { name: string }[]
  projects: readonly {
    id: string
    name: string
    role: string | null
    url: string | null
    startMonth: string | null
    endMonth: string | null
    summary: string | null
    skills: readonly string[]
  }[]
  languages: readonly { name: string; level: string | null }[]
  certifications: readonly {
    id: string
    name: string
    issuer: string | null
    issueMonth: string | null
    expiryMonth: string | null
    credentialUrl: string | null
  }[]
  links: readonly { kind: string; url: string }[]
}

export type NewResumeVersion = {
  userId: string
  kind: ResumeKind
  version: number
  parentVersionId: string | null
  origin: ResumeOrigin
  assistance: ResumeAssistance
  templateKey: ResumeTemplateKey
  templateVersion: number
  language: ResumeLanguage
  profileVersionId: string
  profileContentHash: string
  content: ResumeContent
  contentHash: string
  fingerprint: string | null
  rejectedProposals: number
  sessionId: string | null
}

export type ResumeVersionRecord = NewResumeVersion & {
  id: string
  sequence: number
  createdAt: Date
}

export type ResumeGenerationRequest = {
  templateKey: ResumeTemplateKey
  language: ResumeLanguage
  assistance: ResumeAssistance
}

export type NewResumeGeneration = ResumeGenerationRequest & {
  userId: string
  kind: ResumeKind
  templateVersion: number
  fingerprint: string
  profileVersionId: string
  holderName: string | null
  sessionId: string | null
}

export type ResumeGenerationRecord = NewResumeGeneration & {
  id: string
  status: ResumeGenerationStatus
  stage: ResumeStage
  resumeVersionId: string | null
  runId: string | null
  failure: ResumeGenerationFailure | null
  createdAt: Date
  updatedAt: Date
}

export type NewResumeRender = {
  userId: string
  resumeVersionId: string
  renderFingerprint: string
}

export type ResumeRenderRecord = NewResumeRender & {
  id: string
  status: ResumeRenderStatus
  fileKey: string | null
  fileHash: string | null
  byteSize: number | null
  pageCount: number | null
  runId: string | null
  failure: ResumeRenderFailure | null
  createdAt: Date
  updatedAt: Date
}

export type CompletedResumeRender = {
  fileKey: string
  fileHash: string
  byteSize: number
  pageCount: number
}

export type NewResumeApproval = {
  userId: string
  kind: ResumeKind
  resumeVersionId: string
  contentHash: string
  fileHash: string
  profileVersionId: string
  sessionId: string | null
}

export type ResumeApprovalRecord = NewResumeApproval & {
  id: string
  sequence: number
  approvedAt: Date
}

export type ResumeResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: "invalid_input" | "unsupported_claims"; issues: ResumeIssues }
  | { ok: false; error: Exclude<ResumeError, "invalid_input" | "unsupported_claims"> }

export type ResumeIssues = Record<string, ResumeClaimRejection | "required" | "unknown_fact" | "duplicate">

export type ResumeGenerationView = {
  id: string
  status: ResumeGenerationStatus
  stage: ResumeStage
  templateKey: ResumeTemplateKey
  language: ResumeLanguage
  assistance: ResumeAssistance
  resumeVersionId: string | null
  failure: ResumeGenerationFailure | null
  runId: string | null
  startedAt: Date
  updatedAt: Date
}

export type ResumeRenderView = {
  status: ResumeRenderStatus
  fileHash: string | null
  byteSize: number | null
  pageCount: number | null
  failure: ResumeRenderFailure | null
}

export type ResumeVersionView = {
  id: string
  version: number
  origin: ResumeOrigin
  assistance: ResumeAssistance
  template: ResumeTemplateRef
  language: ResumeLanguage
  profileVersion: number
  profileCurrent: boolean
  content: ResumeContent
  contentHash: string
  rejectedProposals: number
  createdAt: Date
  render: ResumeRenderView | null
  approvedAt: Date | null
}

export type ResumeGateState = "approved" | "invalidated" | "not_approved"

export type ResumeGate = {
  state: ResumeGateState
  approval: { resumeVersionId: string; contentHash: string; fileHash: string; approvedAt: Date } | null
}

export type MasterResumeOverview = {
  gate: ResumeGate
  latest: ResumeVersionView | null
  factContent: ResumeContent | null
  generation: ResumeGenerationView | null
  versions: readonly { id: string; version: number; origin: ResumeOrigin; createdAt: Date; approved: boolean }[]
}

export type ResumeTemplatePreview = {
  svg: string
}

export type ResumePreview = {
  bytes: Uint8Array
  fileHash: string
  pageCount: number
  fileName: string
}

export type GenerationRequestOutcome =
  | { kind: "reused"; version: ResumeVersionView }
  | { kind: "started"; generation: ResumeGenerationView }
  | { kind: "in_progress"; generation: ResumeGenerationView }

export type ResumeWordingRequest = {
  language: ResumeLanguage
  headline: string | null
  summary: string | null
  experiences: readonly { ref: ResumeFactRef; title: string; organization: string; summary: string }[]
  projects: readonly { ref: ResumeFactRef; name: string; summary: string }[]
}

export type ResumeWordingModel = (request: ResumeWordingRequest) => Promise<unknown>

export type ResumeEvent =
  | { type: "resume.generation.requested"; generationId: string; assistance: ResumeAssistance }
  | { type: "resume.generation.reused"; resumeVersionId: string }
  | { type: "resume.generation.ready"; generationId: string; resumeVersionId: string; rejectedProposals: number }
  | { type: "resume.generation.failed"; generationId: string; failure: ResumeGenerationFailure }
  | { type: "resume.version.edited"; resumeVersionId: string; version: number }
  | { type: "resume.render.ready"; renderId: string; reused: boolean; pageCount: number }
  | { type: "resume.render.failed"; renderId: string; failure: ResumeRenderFailure }
  | { type: "resume.approved"; approvalId: string; resumeVersionId: string; version: number }
  | { type: "resume.proposal.rejected"; ref: ResumeFactRef; reason: ResumeClaimRejection }

export type ResumeEventSink = (event: ResumeEvent) => void
