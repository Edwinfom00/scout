import type { PersonaCatalog, PersonaCreator, PersonaIssues } from "@/modules/agent-persona/@types"
import type { AiProcessingDecision } from "@/modules/consent/@types"
import type {
  GeographicFeatureCollection,
  GeographicTargetContent,
  GeographyIssues,
  PlaceCandidate,
} from "@/modules/geography/@types"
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
import type { ONBOARDING_STAGE_KEYS, ONBOARDING_STAGE_STATES } from "@/modules/onboarding/constants/journey"
import type { GEOGRAPHY_MAP_MODES, GEOGRAPHY_PICK_TOOLS, GEOGRAPHY_SECTIONS } from "@/modules/onboarding/constants/geography"
import type {
  PROFILE_DIALOG_KINDS,
  PROFILE_ASSIST_ERRORS,
  PROFILE_ASSIST_STATES,
  ONBOARDING_ERRORS,
  PERSONA_STAGE_ERRORS,
  PROFILE_STAGE_ERRORS,
  GEOGRAPHY_STAGE_ERRORS,
} from "@/modules/onboarding/constants/messages"

type Member<T extends readonly unknown[]> = T[number]

export type OnboardingStageKey = Member<typeof ONBOARDING_STAGE_KEYS>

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

export type OnboardingRecordStates = {
  notice: BaseNoticeState
  aiConsent: AiConsentState
  persona: PersonaStageState
  profile: ProfileStageState
  validatedCv: ResumeGateState
  geography: GeographyStageState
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

export type GeographyPickTool = Member<typeof GEOGRAPHY_PICK_TOOLS>

export type GeographySection = Member<typeof GEOGRAPHY_SECTIONS>
