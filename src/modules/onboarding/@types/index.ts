import type { PersonaCatalog, PersonaCreator, PersonaIssues } from "@/modules/agent-persona/@types"
import type { ToolkitSlug } from "@/lib/composio/toolkits"
import type {
  ConnectionAccess,
  ConnectionCheck,
  CatalogToolkit,
  ToolCategory,
  ToolConnectionDecision,
  ToolSource,
  ToolConnectionsStage,
} from "@/modules/connections/@types"
import type { AiProcessingDecision } from "@/modules/consent/@types"
import type {
  ActionClassDecisionKind,
  ActionClassKey,
  ActionClassRule,
  ActionConnection,
  DelegationMode,
  PolicyDocument,
  PolicyLanguage,
  PolicyMaterialSection,
  PolicyState,
} from "@/modules/delegation/@types"
import type {
  TemplateIssues,
  TemplateKey,
  TemplateLanguage,
  TemplateMode,
  TemplatePreviewValues,
  TemplatePurpose,
} from "@/modules/templates/@types"
import type {
  GeographicFeatureCollection,
  GeographicTargetContent,
  GeographyIssues,
  PlaceCandidate,
} from "@/modules/geography/@types"
import type {
  CareerObjectivesContent,
  CareerObjectivesIssues,
  ObjectivesSuggestion,
} from "@/modules/targeting/@types"
import type {
  CvImportError,
  CvImportView,
  EntryProposal,
  ProfileFacts,
  ProfileIssues,
  SkillSuggestion,
} from "@/modules/professional-profile/@types"
import type {
  GenerationRequestOutcome,
  MasterResumeOverview,
  ResumeError,
  ResumeGate,
  ResumeGateState,
  ResumeIssues,
  ResumeLanguage,
  ResumeVersionView,
} from "@/modules/resume/@types"
import type { AgentState, ReadinessEvidenceReference } from "@/modules/identity/@types"
import type {
  EDITABLE_ONBOARDING_STAGES,
  ONBOARDING_STAGE_KEYS,
  ONBOARDING_STAGE_STATES,
} from "@/modules/onboarding/constants/journey"
import type {
  ACTIVATION_STAGE_ERRORS,
  ACTIVATION_STAGE_STATES,
  READINESS_GATES,
  READINESS_REASONS,
  READINESS_STATUSES,
} from "@/modules/onboarding/constants/readiness"
import type { GEOGRAPHY_MAP_MODES, GEOGRAPHY_SECTIONS } from "@/modules/onboarding/constants/geography"
import type {
  PROFILE_DIALOG_KINDS,
  PROFILE_ASSIST_ERRORS,
  PROFILE_ASSIST_STATES,
  ONBOARDING_ERRORS,
  PERSONA_STAGE_ERRORS,
  PROFILE_STAGE_ERRORS,
  GEOGRAPHY_STAGE_ERRORS,
  CAREER_OBJECTIVES_STAGE_ERRORS,
  TOOL_CONNECTIONS_STAGE_ERRORS,
  AUTONOMY_STAGE_ERRORS,
  AGREEMENT_STAGE_ERRORS,
} from "@/modules/onboarding/constants/messages"

type Member<T extends readonly unknown[]> = T[number]

export type OnboardingStageKey = Member<typeof ONBOARDING_STAGE_KEYS>

export type EditableOnboardingStage = Member<typeof EDITABLE_ONBOARDING_STAGES>

export type OnboardingStageState = Member<typeof ONBOARDING_STAGE_STATES>

export type OnboardingError = Member<typeof ONBOARDING_ERRORS>

export type OnboardingStage = {
  key: OnboardingStageKey
  state: OnboardingStageState
  available: boolean
}

export type OnboardingProgress = {
  journeyVersion: string
  stages: readonly OnboardingStage[]
  currentStage: OnboardingStageKey | null
}

export type BaseNoticeState = "acknowledged" | "not_acknowledged" | "reacknowledgement_required"

export type AiConsentState = "granted" | "declined" | "not_decided" | "redecision_required"

export type PersonaStageState = "confirmed" | "not_confirmed"

export type ProfileStageState = "confirmed" | "not_confirmed"

export type GeographyStageState = "confirmed" | "not_confirmed"

export type CareerObjectivesStageState = "confirmed" | "not_confirmed"

export type ToolConnectionsStageState = ToolConnectionsStage

export type AutonomyStageState = "not_started" | "in_progress" | "boundaries_set" | "policy_approved" | "policy_invalidated"

export type AgreementStageState = "accepted" | "not_accepted" | "reconsent_required" | "unavailable"

export type OnboardingRecordStates = {
  notice: BaseNoticeState
  aiConsent: AiConsentState
  persona: PersonaStageState
  profile: ProfileStageState
  validatedCv: ResumeGateState
  geography: GeographyStageState
  careerObjectives: CareerObjectivesStageState
  toolConnections: ToolConnectionsStageState
  autonomyBoundaries: AutonomyStageState
  agreement: AgreementStageState
  activation: ActivationStageState
}

export type BaseNoticeBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: readonly string[] }
  | { kind: "table"; header: readonly string[]; rows: readonly (readonly string[])[] }

export type BaseNoticeDocument = {
  title: string
  version: string
  contentHash: string
  isDraft: boolean
  language: string
  preamble: readonly BaseNoticeBlock[]
  sections: readonly { id: string; title: string; blocks: readonly BaseNoticeBlock[] }[]
  requiredAcknowledgements: readonly string[]
}

export type AiConsentDecisionReceipt = {
  decision: AiProcessingDecision
  version: string
  decidedAt: Date
}

export type AiConsentOverview = {
  state: AiConsentState
  notice: BaseNoticeDocument | null
  decision: AiConsentDecisionReceipt | null
}

export type AgentPersonaView = {
  version: number
  displayName: string
  avatarKey: string
  avatarImage: string
  accentColorKey: string
  personalityPresetKey: string
  conversationLanguage: string
  createdBy: PersonaCreator
  confirmedAt: Date
}

export type PersonaOverview = {
  state: PersonaStageState
  current: AgentPersonaView | null
  catalog: PersonaCatalog
}

export type ProfileAssistState = Member<typeof PROFILE_ASSIST_STATES>

export type ProfileAgent = {
  displayName: string
  avatarImage: string
  accentColorKey: string
}

export type ConfirmedProfileView = {
  version: number
  facts: ProfileFacts
  confirmedAt: Date
}

export type ProfileOverview = {
  state: ProfileStageState
  current: ConfirmedProfileView | null
  assist: ProfileAssistState
  draftKey: string
}

export type ResumeStageOverview = {
  master: MasterResumeOverview
  assist: ProfileAssistState
  defaultLanguage: ResumeLanguage
}

export type GeographyStageOverview = {
  view: GeographyStageView
  draftKey: string
}

export type OnboardingOverview = {
  firstName: string | null
  progress: OnboardingProgress
  notice: BaseNoticeDocument | null
  noticeState: BaseNoticeState
  acknowledgement: { version: string; acknowledgedAt: Date } | null
  aiConsent: AiConsentOverview
  persona: PersonaOverview
  profile: ProfileOverview
  resume: ResumeStageOverview
  geography: GeographyStageOverview
  careerObjectives: CareerObjectivesStageOverview
  toolConnections: ToolConnectionsStageOverview
  autonomy: AutonomyStageOverview
  agreement: AgreementStageOverview
  activation: ActivationOverview
}

export type OnboardingResult = { ok: true } | { ok: false; error: OnboardingError }

export type PersonaStageError = Member<typeof PERSONA_STAGE_ERRORS>

export type PersonaStageResult =
  | { ok: true }
  | { ok: false; error: "invalid_input"; issues: PersonaIssues }
  | { ok: false; error: Exclude<PersonaStageError, "invalid_input"> }

export type ProfileStageError = Member<typeof PROFILE_STAGE_ERRORS>

export type ProfileStageResult =
  | { ok: true }
  | { ok: false; error: "invalid_input"; issues: ProfileIssues }
  | { ok: false; error: Exclude<ProfileStageError, "invalid_input"> }

export type ProfileAssistError = Member<typeof PROFILE_ASSIST_ERRORS>

export type EntryAssistResult = { ok: true; proposal: EntryProposal } | { ok: false; error: ProfileAssistError }

export type SkillAssistResult =
  | { ok: true; skills: readonly SkillSuggestion[] }
  | { ok: false; error: ProfileAssistError }

export type CvImportStageError = CvImportError | "unauthenticated" | "consent_required"

export type CvImportStageResult = { ok: true; job: CvImportView } | { ok: false; error: CvImportStageError }

export type CvImportReadStageResult =
  | { ok: true; job: CvImportView | null }
  | { ok: false; error: "unauthenticated" | "store_unavailable" }

export type CvImportDismissResult = { ok: true } | { ok: false; error: "unauthenticated" | "store_unavailable" }

export type ProfileDialogKind = Member<typeof PROFILE_DIALOG_KINDS>

export type ResumeStageError = ResumeError

export type ResumeStageResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: "invalid_input" | "unsupported_claims"; issues: ResumeIssues }
  | { ok: false; error: Exclude<ResumeStageError, "invalid_input" | "unsupported_claims"> }

export type ResumeGenerationStageResult = ResumeStageResult<GenerationRequestOutcome>

export type ResumeVersionStageResult = ResumeStageResult<ResumeVersionView>

export type ResumeApprovalStageResult = ResumeStageResult<ResumeGate>

export type ResumeOverviewStageResult = ResumeStageResult<MasterResumeOverview>

export type ResumeDownloadStageResult = ResumeStageResult<{ url: string; expiresAt: Date; fileHash: string }>

export type ResumeRunAccessStageResult = ResumeStageResult<{ runId: string; accessToken: string; expiresAt: Date }>

export type GeographyStageError = Member<typeof GEOGRAPHY_STAGE_ERRORS>

export type GeographyStageFailure =
  | { ok: false; error: "invalid_input"; issues: GeographyIssues }
  | { ok: false; error: Exclude<GeographyStageError, "invalid_input"> }

export type ConfirmedGeographyView = {
  targetVersionId: string
  version: number
  target: GeographicTargetContent
  placeDataVersion: string
  contentHash: string
  confirmedAt: Date
}

export type GeographyStageView = {
  state: GeographyStageState
  current: ConfirmedGeographyView | null
  features: GeographicFeatureCollection | null
}

export type GeographyStageResult = { ok: true; value: GeographyStageView } | GeographyStageFailure

export type GeographyPlaceSearchStageResult =
  | { ok: true; value: readonly PlaceCandidate[] }
  | { ok: false; error: "invalid_input" | "unauthenticated" | "place_data_unavailable" }

export type GeographyMapMode = Member<typeof GEOGRAPHY_MAP_MODES>

export type GeographySection = Member<typeof GEOGRAPHY_SECTIONS>

export type CareerObjectivesStageError = Member<typeof CAREER_OBJECTIVES_STAGE_ERRORS>

export type ConfirmedCareerObjectivesView = {
  objectivesVersionId: string
  version: number
  objectives: CareerObjectivesContent
  contentHash: string
  confirmedAt: Date
}

export type CareerObjectivesStageView = {
  state: CareerObjectivesStageState
  current: ConfirmedCareerObjectivesView | null
}

export type CareerObjectivesSuggestions = {
  titles: readonly string[]
  skills: readonly string[]
  organizations: readonly string[]
}

export type CurrencyOption = {
  code: string
  name: string
  flag: string | null
}

export type CurrencyChoices = {
  state: "available" | "unavailable"
  options: readonly CurrencyOption[]
  suggested: readonly string[]
}

export type CareerObjectivesStageOverview = {
  view: CareerObjectivesStageView
  suggestions: CareerObjectivesSuggestions
  currencies: CurrencyChoices
  assist: ProfileAssistState
  draftKey: string
}

export type CareerObjectivesStageResult =
  | { ok: true; value: CareerObjectivesStageView }
  | { ok: false; error: "invalid_input"; issues: CareerObjectivesIssues }
  | { ok: false; error: Exclude<CareerObjectivesStageError, "invalid_input"> }

export type ObjectivesAssistStageResult = { ok: true; value: ObjectivesSuggestion } | { ok: false; error: ProfileAssistError }

export type ToolConnectionsStageError = Member<typeof TOOL_CONNECTIONS_STAGE_ERRORS>

export type CatalogToolkitView = CatalogToolkit

export type ToolConnectionView = {
  toolkit: ToolkitSlug
  source: ToolSource
  category: ToolCategory | null
  catalog: CatalogToolkitView | null
  offeredAccess: readonly ConnectionAccess[]
  recommended: boolean
  decision: ToolConnectionDecision | null
  access: readonly ConnectionAccess[]
  decidedAt: Date | null
  resolved: boolean
}

export type ToolConnectionsStageView = {
  state: ToolConnectionsStageState
  tools: readonly ToolConnectionView[]
}

export type ToolConnectionsStageOverview = {
  view: ToolConnectionsStageView
  available: boolean
}

export type ToolConnectionsStageResult =
  | { ok: true; value: ToolConnectionsStageView }
  | { ok: false; error: ToolConnectionsStageError }

export type ToolCatalogSearchStageResult =
  | { ok: true; value: readonly CatalogToolkitView[] }
  | { ok: false; error: ToolConnectionsStageError }

export type ToolConnectionVerifyStageResult =
  | { ok: true; value: { check: ConnectionCheck; view: ToolConnectionsStageView } }
  | { ok: false; error: ToolConnectionsStageError }

export type AutonomyStageError = Member<typeof AUTONOMY_STAGE_ERRORS>

export type ActionClassView = {
  actionClass: ActionClassKey
  connection: ActionConnection
  eligible: boolean
  effective: boolean
  decision: ActionClassDecisionKind | null
  dailyLimit: number | null
  decidedAt: Date | null
  rules: readonly ActionClassRule[]
}

export type TemplateVersionView = {
  version: number
  language: TemplateLanguage
  subject: string
  body: string
  allowedModes: readonly TemplateMode[]
  confirmedAt: Date
}

export type TemplateView = {
  templateKey: TemplateKey
  purpose: TemplatePurpose
  reviewed: boolean
  current: TemplateVersionView | null
}

export type PolicyVersionView = {
  id: string
  version: number
  language: PolicyLanguage
  contentHash: string
  pageCount: number
  wordCount: number
  generatedAt: Date
  document: PolicyDocument
}

export type PolicyView = {
  state: PolicyState
  previouslyApproved: boolean
  latest: PolicyVersionView | null
  approval: { version: number; approvedAt: Date; acknowledgedSections: readonly PolicyMaterialSection[] } | null
}

export type AutonomyStageView = {
  state: AutonomyStageState
  policy: PolicyView
  mode: { mode: DelegationMode; selectedAt: Date } | null
  actionClasses: readonly ActionClassView[]
  templates: readonly TemplateView[]
}

export type AutonomyStageOverview = {
  view: AutonomyStageView
  preview: Partial<TemplatePreviewValues>
  defaultLanguage: TemplateLanguage
}

export type AutonomyStageResult = { ok: true; value: AutonomyStageView } | { ok: false; error: AutonomyStageError }

export type TemplateStageResult =
  | { ok: true; value: AutonomyStageView }
  | { ok: false; error: "invalid_input"; issues: TemplateIssues }
  | { ok: false; error: Exclude<AutonomyStageError, "invalid_input"> }

export type AgreementStageError = Member<typeof AGREEMENT_STAGE_ERRORS>

export type AgreementAcceptanceView = {
  version: string
  contentHash: string
  isDraft: boolean
  acknowledgedSectionIds: readonly string[]
  acceptedAt: Date
}

export type AgreementStageOverview = {
  state: AgreementStageState
  document: BaseNoticeDocument | null
  acceptance: AgreementAcceptanceView | null
  wordCount: number
}

export type AgreementStageResult = { ok: true } | { ok: false; error: AgreementStageError }

export type ReadinessGate = Member<typeof READINESS_GATES>

export type ReadinessReason = Member<typeof READINESS_REASONS>

export type ReadinessStatus = Member<typeof READINESS_STATUSES>

export type ActivationStageState = Member<typeof ACTIVATION_STAGE_STATES>

export type ActivationStageError = Member<typeof ACTIVATION_STAGE_ERRORS>

export type ReadinessAgentState = AgentState | "not_provisioned"

export type ReadinessInput = {
  journeyVersion: string
  records: Omit<OnboardingRecordStates, "activation">
  modeSelected: boolean
  agentState: ReadinessAgentState
  references: Partial<Record<ReadinessGate, string>>
}

export type ReadinessGateResult = {
  gate: ReadinessGate
  passed: boolean
  reason: ReadinessReason | null
  stage: OnboardingStageKey | null
}

export type ReadinessDecision =
  | {
      status: "ready"
      gates: readonly ReadinessGateResult[]
      reasons: readonly []
      fingerprint: string
      references: readonly ReadinessEvidenceReference[]
    }
  | {
      status: "not_ready"
      gates: readonly ReadinessGateResult[]
      reasons: readonly ReadinessReason[]
      fingerprint: null
      references: readonly ReadinessEvidenceReference[]
    }

export type ActivationReceipt = {
  activatedAt: Date
  fingerprint: string
}

export type ActivationOverview = {
  state: ActivationStageState
  status: ReadinessStatus
  gates: readonly ReadinessGateResult[]
  mode: DelegationMode | null
  agreementIsDraft: boolean
  receipt: ActivationReceipt | null
}

export type ActivationStageResult =
  | { ok: true; receipt: ActivationReceipt }
  | { ok: false; error: ActivationStageError; reasons?: readonly ReadinessReason[] }
