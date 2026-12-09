import "server-only"
import { getLocale } from "next-intl/server"
import { redirect } from "@/i18n/navigation"
import type { PersonaCatalog, PersonaStatus } from "@/modules/agent-persona/@types"
import { getMyPersonaStatus, getPersonaCatalog } from "@/modules/agent-persona/server/queries"
import type { AnyLegalDocumentVersion } from "@/modules/consent/@types"
import {
  getAiProcessingNoticeForReview,
  getLegalDocumentForReview,
  getMyAiProcessingStatus,
  getMyConsentStatus,
  getMyPrivateInferenceDecision,
} from "@/modules/consent/server/queries"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  AgentPersonaView,
  BaseNoticeDocument,
  ProfileAssistState,
  OnboardingOverview,
  OnboardingProgress,
} from "@/modules/onboarding/@types"
import { PROFILE_ASSIST_INFERENCE } from "@/modules/onboarding/constants/messages"
import type { ProfileStatus } from "@/modules/professional-profile/@types"
import { isProfileAssistConfigured } from "@/modules/professional-profile/server/profile-assist"
import { getMyProfileStatus } from "@/modules/professional-profile/server/queries"
import { getMasterResumeGate } from "@/modules/resume/server/queries"
import { BASE_NOTICE_DOCUMENT_KIND } from "@/modules/onboarding/constants/journey"
import { ONBOARDING_ROUTES } from "@/modules/onboarding/constants/routes"
import {
  deriveOnboardingProgress,
  toAiConsentState,
  toBaseNoticeState,
} from "@/modules/onboarding/server/onboarding-progress"

export class OnboardingStateUnavailableError extends Error {
  constructor() {
    super("Onboarding state is unavailable")
    this.name = "OnboardingStateUnavailableError"
  }
}

function firstNameOf(name: string | null | undefined) {
  const first = name?.trim().split(/\s+/)[0]
  return first ? first : null
}

function toNoticeDocument(document: AnyLegalDocumentVersion): BaseNoticeDocument {
  return {
    title: document.title,
    version: document.version,
    contentHash: document.contentHash,
    isDraft: document.status === "draft",
    language: document.language,
    preamble: document.preamble,
    sections: document.sections,
    requiredAcknowledgements: document.requiredAcknowledgements,
  }
}

function toPersonaView(status: PersonaStatus, catalog: PersonaCatalog): AgentPersonaView | null {
  if (status.state !== "confirmed") return null
  const persona = status.current
  const avatar =
    catalog.avatars.find((candidate) => candidate.key === persona.avatarKey) ??
    catalog.avatars.find((candidate) => candidate.key === catalog.defaults.avatarKey)

  return {
    version: persona.version,
    displayName: persona.displayName,
    avatarKey: persona.avatarKey,
    avatarImage: avatar?.image ?? "",
    accentColorKey: persona.accentColorKey,
    personalityPresetKey: persona.personalityPresetKey,
    conversationLanguage: persona.conversationLanguage,
    createdBy: persona.createdBy,
    confirmedAt: persona.createdAt,
  }
}

function toConfirmedProfile(status: ProfileStatus) {
  if (status.state !== "confirmed") return null
  return { version: status.current.version, facts: status.current.facts, confirmedAt: status.current.createdAt }
}

async function profileAssistState(): Promise<ProfileAssistState> {
  if (!isProfileAssistConfigured()) return "not_configured"
  const inference = await getMyPrivateInferenceDecision(PROFILE_ASSIST_INFERENCE)
  return inference.allowed ? "available" : "consent_required"
}

export async function getOnboardingOverview(): Promise<OnboardingOverview> {
  const session = await getCurrentSession()
  if (!session) {
    return redirect({ href: AUTH_ROUTES.signIn, locale: await getLocale() })
  }

  const [statuses, aiStatus, personaStatus, profileStatus, assist, resumeGate] = await Promise.all([
    getMyConsentStatus(),
    getMyAiProcessingStatus(),
    getMyPersonaStatus(),
    getMyProfileStatus(),
    profileAssistState(),
    getMasterResumeGate(session.user.id),
  ])
  if (!statuses.ok || !aiStatus.ok || !personaStatus.ok || !profileStatus.ok || !resumeGate.ok) {
    throw new OnboardingStateUnavailableError()
  }

  const noticeStatus = statuses.value.find(
    (status) => status.documentKind === BASE_NOTICE_DOCUMENT_KIND,
  )
  const noticeState = toBaseNoticeState(noticeStatus?.state ?? "not_accepted")
  const aiConsentState = toAiConsentState(aiStatus.value.state)
  const document = getLegalDocumentForReview(BASE_NOTICE_DOCUMENT_KIND)
  const aiNotice = getAiProcessingNoticeForReview()
  const aiDecision = aiStatus.value.decision
  const personaState = personaStatus.value.state
  const personaCatalog = getPersonaCatalog()

  return {
    firstName: firstNameOf(session.user.name),
    progress: deriveOnboardingProgress({
      notice: noticeState,
      aiConsent: aiConsentState,
      persona: personaState,
      profile: profileStatus.value.state,
      validatedCv: resumeGate.value.state,
    }),
    noticeState,
    acknowledgement:
      noticeState === "acknowledged" && noticeStatus?.acceptance
        ? {
            version: noticeStatus.acceptance.documentVersion,
            acknowledgedAt: noticeStatus.acceptance.acceptedAt,
          }
        : null,
    notice: document && toNoticeDocument(document),
    aiConsent: {
      state: aiConsentState,
      notice: aiNotice && toNoticeDocument(aiNotice.notice),
      decision:
        (aiConsentState === "granted" || aiConsentState === "declined") && aiDecision
          ? {
              decision: aiDecision.decision,
              version: aiDecision.noticeVersion,
              decidedAt: aiDecision.decidedAt,
            }
          : null,
    },
    persona: {
      state: personaState,
      current: toPersonaView(personaStatus.value, personaCatalog),
      catalog: personaCatalog,
    },
    profile: {
      state: profileStatus.value.state,
      current: toConfirmedProfile(profileStatus.value),
      assist,
      draftKey: session.user.id,
    },
  }
}

export async function getOnboardingProgress(userId: string): Promise<OnboardingProgress | null> {
  const [statuses, aiStatus, personaStatus, profileStatus, resumeGate] = await Promise.all([
    getMyConsentStatus(),
    getMyAiProcessingStatus(),
    getMyPersonaStatus(),
    getMyProfileStatus(),
    getMasterResumeGate(userId),
  ])
  if (!statuses.ok || !aiStatus.ok || !personaStatus.ok || !profileStatus.ok || !resumeGate.ok) return null
  const noticeStatus = statuses.value.find((status) => status.documentKind === BASE_NOTICE_DOCUMENT_KIND)
  return deriveOnboardingProgress({
    notice: toBaseNoticeState(noticeStatus?.state ?? "not_accepted"),
    aiConsent: toAiConsentState(aiStatus.value.state),
    persona: personaStatus.value.state,
    profile: profileStatus.value.state,
    validatedCv: resumeGate.value.state,
  })
}

export async function redirectToStart(): Promise<never> {
  const session = await getCurrentSession()
  const href = session ? ONBOARDING_ROUTES.onboarding : AUTH_ROUTES.signIn
  return redirect({ href, locale: await getLocale() })
}
