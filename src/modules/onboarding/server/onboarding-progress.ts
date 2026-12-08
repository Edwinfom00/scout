import "server-only"
import type { LegalConsentState } from "@/modules/consent/@types"
import type {
  BaseNoticeState,
  OnboardingProgress,
  OnboardingStage,
  OnboardingStageKey,
  OnboardingStageState,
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

export function toBaseNoticeState(consentState: LegalConsentState): BaseNoticeState {
  if (consentState === "accepted") return "acknowledged"
  if (consentState === "reconsent_required") return "reacknowledgement_required"
  return "not_acknowledged"
}

function isAvailable(key: OnboardingStageKey) {
  return (AVAILABLE_ONBOARDING_STAGES as readonly OnboardingStageKey[]).includes(key)
}

export function deriveOnboardingProgress(noticeState: BaseNoticeState): OnboardingProgress {
  const stages: OnboardingStage[] = ONBOARDING_STAGE_KEYS.map((key) => ({
    key,
    state: key === "account_and_notices" ? NOTICE_STAGE_STATES[noticeState] : "not_started",
    available: isAvailable(key),
  }))

  const current = stages.find((stage) => !FINISHED_STATES.includes(stage.state))

  return {
    journeyVersion: ONBOARDING_JOURNEY_VERSION,
    stages,
    currentStage: current?.key ?? null,
  }
}
