import type {
  TEMPLATE_ISSUE_CODES,
  TEMPLATE_KEYS,
  TEMPLATE_LANGUAGES,
  TEMPLATE_MODES,
  TEMPLATE_PURPOSES,
  TEMPLATE_VARIABLES,
  TEMPLATES_ERRORS,
} from "@/modules/templates/constants/templates"

type Member<T extends readonly unknown[]> = T[number]

export type TemplateKey = Member<typeof TEMPLATE_KEYS>

export type TemplatePurpose = (typeof TEMPLATE_PURPOSES)[TemplateKey]

export type TemplateMode = Member<typeof TEMPLATE_MODES>

export type TemplateLanguage = Member<typeof TEMPLATE_LANGUAGES>

export type TemplateVariable = Member<typeof TEMPLATE_VARIABLES>

export type TemplatesError = Member<typeof TEMPLATES_ERRORS>

export type TemplateIssueCode = Member<typeof TEMPLATE_ISSUE_CODES>

export type TemplateIssues = Partial<Record<"templateKey" | "language" | "subject" | "body" | "allowedModes", TemplateIssueCode>>

export type TemplatesResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: "invalid_input"; issues: TemplateIssues }
  | { ok: false; error: Exclude<TemplatesError, "invalid_input"> }

export type TemplatesSubject = {
  userId: string
  sessionId: string | null
}

export type TemplateText = {
  subject: string
  body: string
}

export type TemplateContent = TemplateText & {
  templateKey: TemplateKey
  purpose: TemplatePurpose
  language: TemplateLanguage
  allowedModes: readonly TemplateMode[]
}

export type TemplateVersionRecord = TemplateContent & {
  id: string
  sequence: number
  userId: string
  version: number
  catalogVersion: string
  contentHash: string
  sessionId: string | null
  createdAt: Date
}

export type NewTemplateVersion = Omit<TemplateVersionRecord, "id" | "sequence" | "createdAt">

export type TemplateState = {
  templateKey: TemplateKey
  purpose: TemplatePurpose
  current: TemplateVersionRecord | null
  reviewed: boolean
}

export type TemplatesReviewState = "reviewed" | "in_progress" | "not_reviewed"

export type TemplatesStatus = {
  state: TemplatesReviewState
  catalogVersion: string
  templates: readonly TemplateState[]
}

export type TemplatePreviewValues = Record<TemplateVariable, string>

export type TemplatesChange = {
  type: "templates.version_confirmed"
  userId: string
  templateVersionId: string
  templateKey: TemplateKey
  version: number
  language: TemplateLanguage
  allowedModes: readonly TemplateMode[]
}

export type TemplatesChangeSink = (change: TemplatesChange) => void | Promise<void>
