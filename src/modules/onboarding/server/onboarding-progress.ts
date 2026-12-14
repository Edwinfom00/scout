import "server-only"
import type { AiProcessingConsentState, LegalConsentState } from "@/modules/consent/@types"
import type { ResumeGateState } from "@/modules/resume/@types"
import type {
  ActivationStageState,
  AgreementStageState,
  AiConsentState,
  AutonomyStageState,
  CareerObjectivesStageState,
  BaseNoticeState,
  GeographyStageState,
  OnboardingProgress,
  OnboardingRecordStates,
  OnboardingStage,
  OnboardingStageKey,
  OnboardingStageState,
  PersonaStageState,
  ProfileStageState,
  ToolConnectionsStageState,
} from "@/modules/onboarding/@types"
import {
  AVAILABLE_ONBOARDING_STAGES,
  ONBOARDING_JOURNEY_VERSION,
  ONBOARDING_STAGE_KEYS,
} from "@/modules/onboarding/constants/journey"

const FINISHED_STATES: readonly OnboardingStageState[] = ["completed", "skipped"]

const NOTICE_STAGE_STATES: Record<BaseNoticeState, OnboardingStageState> = {
  acknowledged: "completed",
  reacknowledgement_required: "invalidated",
  not_acknowledged: "not_started",
}

const AI_CONSENT_STAGE_STATES: Record<AiConsentState, OnboardingStageState> = {
  granted: "completed",
  declined: "completed",
  redecision_required: "invalidated",
  not_decided: "not_started",
}

export function toBaseNoticeState(consentState: LegalConsentState): BaseNoticeState {
  if (consentState === "accepted") return "acknowledged"
  if (consentState === "reconsent_required") return "reacknowledgement_required"
  return "not_acknowledged"
}

export function toAiConsentState(consentState: AiProcessingConsentState): AiConsentState {
  if (consentState === "granted" || consentState === "declined") return consentState
  if (consentState === "redecision_required") return "redecision_required"
  return "not_decided"
}

const PERSONA_STAGE_STATES: Record<PersonaStageState, OnboardingStageState> = {
  confirmed: "completed",
  not_confirmed: "not_started",
}

const PROFILE_STAGE_STATES: Record<ProfileStageState, OnboardingStageState> = {
  confirmed: "completed",
  not_confirmed: "not_started",
}

const VALIDATED_CV_STAGE_STATES: Record<ResumeGateState, OnboardingStageState> = {
  approved: "completed",
  invalidated: "invalidated",
  not_approved: "not_started",
}

const GEOGRAPHY_STAGE_STATES: Record<GeographyStageState, OnboardingStageState> = {
  confirmed: "completed",
  not_confirmed: "not_started",
}

const CAREER_OBJECTIVES_STAGE_STATES: Record<CareerObjectivesStageState, OnboardingStageState> = {
  confirmed: "completed",
  not_confirmed: "not_started",
}

const TOOL_CONNECTIONS_STAGE_STATES: Record<ToolConnectionsStageState, OnboardingStageState> = {
  decided: "completed",
  in_progress: "in_progress",
  not_decided: "not_started",
}

const AUTONOMY_STAGE_STATES: Record<AutonomyStageState, OnboardingStageState> = {
  policy_approved: "completed",
  policy_invalidated: "invalidated",
  boundaries_set: "in_progress",
  in_progress: "in_progress",
  not_started: "not_started",
}

const AGREEMENT_STAGE_STATES: Record<AgreementStageState, OnboardingStageState> = {
  accepted: "completed",
  reconsent_required: "invalidated",
  not_accepted: "not_started",
  unavailable: "not_started",
}

const ACTIVATION_STAGE_STATES: Record<ActivationStageState, OnboardingStageState> = {
  active: "completed",
  not_activated: "not_started",
}

export function toAgreementState(consentState: LegalConsentState): AgreementStageState {
  if (consentState === "accepted" || consentState === "reconsent_required") return consentState
  if (consentState === "document_unavailable") return "unavailable"
  return "not_accepted"
}

function isAvailable(key: OnboardingStageKey, records: OnboardingRecordStates) {
  if (key === "agreement" || key === "activation") return records.agreement !== "unavailable"
  return (AVAILABLE_ONBOARDING_STAGES as readonly OnboardingStageKey[]).includes(key)
}

function stageStateOf(key: OnboardingStageKey, records: OnboardingRecordStates): OnboardingStageState {
  if (key === "account_and_notices") return NOTICE_STAGE_STATES[records.notice]
  if (key === "ai_consent") return AI_CONSENT_STAGE_STATES[records.aiConsent]
  if (key === "persona") return PERSONA_STAGE_STATES[records.persona]
  if (key === "professional_knowledge") return PROFILE_STAGE_STATES[records.profile]
  if (key === "validated_cv") return VALIDATED_CV_STAGE_STATES[records.validatedCv]
  if (key === "geography") return GEOGRAPHY_STAGE_STATES[records.geography]
  if (key === "career_objectives") return CAREER_OBJECTIVES_STAGE_STATES[records.careerObjectives]
  if (key === "tool_connections") return TOOL_CONNECTIONS_STAGE_STATES[records.toolConnections]
  if (key === "autonomy_boundaries") return AUTONOMY_STAGE_STATES[records.autonomyBoundaries]
  if (key === "agreement") return AGREEMENT_STAGE_STATES[records.agreement]
  return ACTIVATION_STAGE_STATES[records.activation]
}

export function deriveOnboardingProgress(records: OnboardingRecordStates): OnboardingProgress {
  const stages: OnboardingStage[] = ONBOARDING_STAGE_KEYS.map((key) => ({
    key,
    state: stageStateOf(key, records),
    available: isAvailable(key, records),
  }))

  const current = stages.find((stage) => !FINISHED_STATES.includes(stage.state))

  return {
    journeyVersion: ONBOARDING_JOURNEY_VERSION,
    stages,
    currentStage: current?.key ?? null,
  }
}

export function isStageUnlocked(progress: OnboardingProgress, key: OnboardingStageKey): boolean {
  const index = progress.stages.findIndex((stage) => stage.key === key)
  if (index === -1) return false
  return progress.stages.slice(0, index).every((stage) => FINISHED_STATES.includes(stage.state))
}
