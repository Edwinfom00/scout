import type { AiProcessingDecision } from "@/modules/consent/@types"
import type { ONBOARDING_STAGE_KEYS, ONBOARDING_STAGE_STATES } from "@/modules/onboarding/constants/journey"
import type { ONBOARDING_ERRORS } from "@/modules/onboarding/constants/messages"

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

export type OnboardingRecordStates = {
  notice: BaseNoticeState
  aiConsent: AiConsentState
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

export type OnboardingOverview = {
  firstName: string | null
  progress: OnboardingProgress
  notice: BaseNoticeDocument | null
  noticeState: BaseNoticeState
  acknowledgement: { version: string; acknowledgedAt: Date } | null
  aiConsent: AiConsentOverview
}

export type OnboardingResult = { ok: true } | { ok: false; error: OnboardingError }
