import type {
  CAREER_FIT_CONCERNS,
  CAREER_FIT_CONDITIONS,
  CAREER_FIT_EXCLUSIONS,
  CAREER_FIT_OUTCOMES,
  CAREER_FIT_REASONS,
  CAREER_OBJECTIVES_ERRORS,
  CAREER_OBJECTIVES_ISSUES,
  OBJECTIVES_ASSIST_ERRORS,
  PAY_PERIODS,
  ROLE_PRIORITIES,
  SENIORITY_LEVELS,
  TARGET_EMPLOYMENT_TYPES,
  UNPUBLISHED_PAY_HANDLING,
} from "@/modules/targeting/constants/objectives"

type Member<T extends readonly unknown[]> = T[number]

export type SeniorityLevel = Member<typeof SENIORITY_LEVELS>

export type TargetEmploymentType = Member<typeof TARGET_EMPLOYMENT_TYPES>

export type RolePriority = Member<typeof ROLE_PRIORITIES>

export type PayPeriod = Member<typeof PAY_PERIODS>

export type UnpublishedPayHandling = Member<typeof UNPUBLISHED_PAY_HANDLING>

export type CareerObjectivesIssue = Member<typeof CAREER_OBJECTIVES_ISSUES>

export type CareerObjectivesIssues = Record<string, CareerObjectivesIssue>

export type CareerObjectivesError = Member<typeof CAREER_OBJECTIVES_ERRORS>

export type CareerObjectivesFailure =
  | { ok: false; error: "invalid_input"; issues: CareerObjectivesIssues }
  | { ok: false; error: Exclude<CareerObjectivesError, "invalid_input"> }

export type CareerObjectivesResult<T> = { ok: true; value: T } | CareerObjectivesFailure

export type RoleTarget = {
  id: string
  title: string
  alternativeTitles: readonly string[]
  seniority: readonly SeniorityLevel[]
  priority: RolePriority
}

export type CompensationExpectation = {
  currency: string
  period: PayPeriod
  minimum: number
  target: number | null
  unpublished: UnpublishedPayHandling
}

export type CareerExclusions = {
  keywords: readonly string[]
  organizations: readonly string[]
  industries: readonly string[]
}

export type CareerObjectivesContent = {
  schemaVersion: number
  roles: readonly RoleTarget[]
  employmentTypes: readonly TargetEmploymentType[]
  industries: readonly string[]
  skills: readonly string[]
  compensation: CompensationExpectation | null
  exclusions: CareerExclusions
}

export type CurrencyRecord = {
  code: string
  name: string
  minorUnits: number | null
  countryCodes: readonly string[]
}

export type CurrencyDirectory = {
  list(): Promise<readonly CurrencyRecord[]>
}

export type CurrencyListResult =
  | { ok: true; value: readonly CurrencyRecord[] }
  | { ok: false; error: "currency_data_unavailable" }

export type TargetingSubject = {
  userId: string
  sessionId: string | null
}

export type NewCareerObjectivesVersion = {
  userId: string
  version: number
  schemaVersion: number
  objectives: CareerObjectivesContent
  contentHash: string
  sessionId: string | null
}

export type CareerObjectivesVersionRecord = NewCareerObjectivesVersion & {
  id: string
  sequence: number
  createdAt: Date
}

export type CareerObjectivesStatus =
  | { state: "not_confirmed"; current: null }
  | { state: "confirmed"; current: CareerObjectivesVersionRecord }

export type CareerObjectivesGate =
  | { state: "not_confirmed"; objectivesVersionId: null; version: null; contentHash: null }
  | { state: "confirmed"; objectivesVersionId: string; version: number; contentHash: string }

export type TargetingChange = {
  type: "targeting.objectives_confirmed"
  userId: string
  objectivesVersionId: string
  version: number
  roleCount: number
  employmentTypes: readonly TargetEmploymentType[]
  hasCompensation: boolean
  exclusionCount: number
}

export type TargetingChangeSink = (change: TargetingChange) => void | Promise<void>

export type OpportunityCompensation = {
  currency: string
  period: PayPeriod
  minimum: number | null
  maximum: number | null
}

export type OpportunityRole = {
  title: string
  organization: string | null
  industries: readonly string[]
  seniority: SeniorityLevel | null
  employmentType: TargetEmploymentType | null
  compensation: OpportunityCompensation | null
}

export type CareerFitOutcome = Member<typeof CAREER_FIT_OUTCOMES>

export type CareerFitReason = Member<typeof CAREER_FIT_REASONS>

export type CareerFitCondition = Member<typeof CAREER_FIT_CONDITIONS>

export type CareerFitConcern = Member<typeof CAREER_FIT_CONCERNS>

export type CareerFitExclusion = Member<typeof CAREER_FIT_EXCLUSIONS>

export type CareerFit = {
  ruleVersion: string
  outcome: CareerFitOutcome
  reasons: readonly CareerFitReason[]
  reviewConditions: readonly CareerFitCondition[]
  concerns: readonly CareerFitConcern[]
  exclusions: readonly CareerFitExclusion[]
  matchedRoleIds: readonly string[]
  priority: RolePriority | null
}

export type ObjectivesAssistError = Member<typeof OBJECTIVES_ASSIST_ERRORS>

export type ObjectivesAssistRequest = {
  headline: string
  roles: readonly { title: string; summary: string; current: boolean }[]
  skills: readonly string[]
  education: readonly string[]
  language: string
  exclude: { titles: readonly string[]; industries: readonly string[]; skills: readonly string[] }
}

export type SuggestedRoleTarget = {
  title: string
  alternativeTitles: readonly string[]
  seniority: readonly SeniorityLevel[]
  reason: string | null
}

export type ObjectivesSuggestion = {
  roles: readonly SuggestedRoleTarget[]
  industries: readonly string[]
  skills: readonly string[]
}

export type ObjectivesSuggestionResult =
  | { ok: true; value: ObjectivesSuggestion }
  | { ok: false; error: ObjectivesAssistError }

export type ObjectivesModel = {
  suggest(request: ObjectivesAssistRequest): Promise<unknown>
}
