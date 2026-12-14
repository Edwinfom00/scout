import "server-only"
import { getLocale } from "next-intl/server"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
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
import {
  describeCatalogToolkits,
  getToolConnectionsStatus,
  isConnectionBrokerConfigured,
} from "@/modules/connections/server/queries"
import type { DelegationStatus, PolicyContext, PolicyStatus } from "@/modules/delegation/@types"
import type { EligibleConnections } from "@/modules/delegation/server/delegation-service"
import { getDelegationStatus, getPolicyStatus } from "@/modules/delegation/server/queries"
import { getGeographyStatus } from "@/modules/geography/server/queries"
import { getCareerObjectivesStatus, listCurrencies } from "@/modules/targeting/server/queries"
import type { AgentStatus } from "@/modules/identity/@types"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { getAgentStatus, hasActivatedAgent, isAgentActivated } from "@/modules/identity/server/agent-commands"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  AgentPersonaView,
  BaseNoticeDocument,
  ProfileAssistState,
  OnboardingOverview,
  OnboardingProgress,
  OnboardingRecordStates,
  ReadinessInput,
} from "@/modules/onboarding/@types"
import { PROFILE_ASSIST_INFERENCE } from "@/modules/onboarding/constants/messages"
import type { ProfileStatus } from "@/modules/professional-profile/@types"
import { isProfileAssistConfigured } from "@/modules/professional-profile/server/profile-assist"
import { getMyProfileStatus } from "@/modules/professional-profile/server/queries"
import type { ResumeLanguage } from "@/modules/resume/@types"
import { RESUME_ASSIST_INFERENCE, RESUME_LANGUAGES } from "@/modules/resume/constants/resume"
import { getMasterResumeGate, getMasterResumeOverview } from "@/modules/resume/server/queries"
import { isResumeAssistConfigured } from "@/modules/resume/server/resume"
import type { TemplateLanguage } from "@/modules/templates/@types"
import { TEMPLATE_LANGUAGES } from "@/modules/templates/constants/templates"
import { getTemplatesStatus } from "@/modules/templates/server/queries"
import { AGREEMENT_DOCUMENT_KIND, BASE_NOTICE_DOCUMENT_KIND } from "@/modules/onboarding/constants/journey"
import { ONBOARDING_ROUTES } from "@/modules/onboarding/constants/routes"
import {
  toCareerObjectivesStageView,
  toCareerObjectivesSuggestions,
  toCurrencyChoices,
} from "@/modules/onboarding/server/career-objectives-stage"
import { autonomyStateOf, eligibleActionConnectionsOf, toAutonomyStageView } from "@/modules/onboarding/server/autonomy-stage"
import { toPolicyContext, type PolicyContextSources } from "@/modules/onboarding/server/policy-context"
import { agreementStageStateOf, toAgreementStageOverview } from "@/modules/onboarding/server/agreement-stage"
import {
  toActivationOverview,
  toActivationState,
  toReadinessInput,
  type ReadinessSources,
} from "@/modules/onboarding/server/activation-stage"
import { evaluateReadiness } from "@/modules/onboarding/server/readiness"
import { toGeographyStageView } from "@/modules/onboarding/server/geography-stage"
import { catalogSlugsOf, toToolConnectionsStageView } from "@/modules/onboarding/server/tool-connections-stage"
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

async function resumeAssistState(): Promise<ProfileAssistState> {
  if (!isResumeAssistConfigured()) return "not_configured"
  const inference = await getMyPrivateInferenceDecision(RESUME_ASSIST_INFERENCE)
  return inference.allowed ? "available" : "consent_required"
}

function resumeLanguageOf(locale: string): ResumeLanguage {
  return (RESUME_LANGUAGES as readonly string[]).includes(locale) ? (locale as ResumeLanguage) : "en"
}

function templateLanguageOf(locale: string): TemplateLanguage {
  return (TEMPLATE_LANGUAGES as readonly string[]).includes(locale) ? (locale as TemplateLanguage) : "en"
}

type AutonomyRecords = { delegation: DelegationStatus; policy: PolicyStatus }

async function loadAutonomyRecords(
  userId: string,
  sources: PolicyContextSources,
): Promise<AutonomyRecords | null> {
  const eligible: EligibleConnections = eligibleActionConnectionsOf(sources.connections)
  const [delegation, policy] = await Promise.all([
    getDelegationStatus(userId, eligible),
    getPolicyStatus(userId, toPolicyContext(sources), eligible),
  ])
  if (!delegation.ok || !policy.ok) return null
  return { delegation: delegation.value, policy: policy.value }
}

function presentText(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export function getOnboardingOverview(): Promise<OnboardingOverview> {
  return loadOnboardingOverview({ redirectWhenActivated: true })
}

export function getOnboardingSettings(): Promise<OnboardingOverview> {
  return loadOnboardingOverview({ redirectWhenActivated: false })
}

async function loadOnboardingOverview({
  redirectWhenActivated,
}: {
  redirectWhenActivated: boolean
}): Promise<OnboardingOverview> {
  const session = await getCurrentSession()
  if (!session) {
    return redirect({ href: AUTH_ROUTES.signIn, locale: await getLocale() })
  }

  const [
    statuses,
    aiStatus,
    personaStatus,
    profileStatus,
    assist,
    resume,
    resumeAssist,
    locale,
    geography,
    objectives,
    currencies,
    connections,
    templates,
    agent,
  ] =
    await Promise.all([
      getMyConsentStatus(),
      getMyAiProcessingStatus(),
      getMyPersonaStatus(),
      getMyProfileStatus(),
      profileAssistState(),
      getMasterResumeOverview(session.user.id),
      resumeAssistState(),
      getLocale(),
      getGeographyStatus(session.user.id),
      getCareerObjectivesStatus(session.user.id),
      listCurrencies(),
      getToolConnectionsStatus(session.user.id),
      getTemplatesStatus(session.user.id),
      getAgentStatus(session.user.id),
    ])
  if (
    !agent.ok ||
    !statuses.ok ||
    !aiStatus.ok ||
    !personaStatus.ok ||
    !profileStatus.ok ||
    !resume.ok ||
    !geography.ok ||
    !objectives.ok ||
    !connections.ok ||
    !templates.ok
  ) {
    throw new OnboardingStateUnavailableError()
  }
  if (redirectWhenActivated && isAgentActivated(agent.value)) {
    return redirect({ href: WORKSPACE_ROUTES.overview, locale: await getLocale() })
  }
  const noticeStatus = statuses.value.find(
    (status) => status.documentKind === BASE_NOTICE_DOCUMENT_KIND,
  )
  const noticeState = toBaseNoticeState(noticeStatus?.state ?? "not_accepted")
  const aiConsentState = toAiConsentState(aiStatus.value.state)
  const agreementStatus = statuses.value.find((status) => status.documentKind === AGREEMENT_DOCUMENT_KIND)
  const agreement = toAgreementStageOverview(
    agreementStatus,
    getLegalDocumentForReview(AGREEMENT_DOCUMENT_KIND),
    toNoticeDocument,
  )
  const autonomy = await loadAutonomyRecords(session.user.id, {
    holderName: session.user.name,
    aiConsent: aiConsentState,
    profile: profileStatus.value,
    resumeGate: resume.value.gate,
    objectives: objectives.value,
    geography: geography.value,
    connections: connections.value,
    templates: templates.value,
  })
  if (autonomy === null) throw new OnboardingStateUnavailableError()
  const document = getLegalDocumentForReview(BASE_NOTICE_DOCUMENT_KIND)
  const aiNotice = getAiProcessingNoticeForReview()
  const aiDecision = aiStatus.value.decision
  const personaState = personaStatus.value.state
  const personaCatalog = getPersonaCatalog()
  const records = {
    notice: noticeState,
    aiConsent: aiConsentState,
    persona: personaState,
    profile: profileStatus.value.state,
    validatedCv: resume.value.gate.state,
    geography: geography.value.state,
    careerObjectives: objectives.value.state,
    toolConnections: connections.value.state,
    autonomyBoundaries: autonomyStateOf(autonomy.delegation, templates.value, autonomy.policy),
    agreement: agreement.state,
  }
  const readinessSources: ReadinessSources = {
    notice: noticeStatus,
    aiConsent: aiStatus.value,
    persona: personaStatus.value,
    profile: profileStatus.value,
    resumeGate: resume.value.gate,
    geography: geography.value,
    objectives: objectives.value,
    delegation: autonomy.delegation,
    policy: autonomy.policy,
    agreement: agreementStatus,
  }
  const readiness = evaluateReadiness(toReadinessInput(records, readinessSources, agent.value))

  return {
    firstName: firstNameOf(session.user.name),
    progress: deriveOnboardingProgress({ ...records, activation: toActivationState(agent.value.state) }),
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
    resume: {
      master: resume.value,
      assist: resumeAssist,
      defaultLanguage: resumeLanguageOf(locale),
    },
    geography: {
      view: toGeographyStageView(geography.value),
      draftKey: session.user.id,
    },
    careerObjectives: {
      view: toCareerObjectivesStageView(objectives.value),
      suggestions: toCareerObjectivesSuggestions(toConfirmedProfile(profileStatus.value)?.facts ?? null),
      currencies: toCurrencyChoices(currencies, geography.value.current?.target ?? null),
      assist,
      draftKey: session.user.id,
    },
    toolConnections: {
      view: toToolConnectionsStageView(connections.value, await describeCatalogToolkits(catalogSlugsOf(connections.value))),
      available: isConnectionBrokerConfigured(),
    },
    autonomy: {
      view: toAutonomyStageView(autonomy.delegation, templates.value, autonomy.policy),
      preview: {
        my_name: presentText(session.user.name),
        my_headline: presentText(profileStatus.value.state === "confirmed" ? profileStatus.value.current.facts.headline : null),
        role_title: presentText(objectives.value.current?.objectives.roles[0]?.title),
      },
      defaultLanguage: templateLanguageOf(locale),
    },
    agreement,
    activation: toActivationOverview(readiness, agent.value, readinessSources),
  }
}

export type OnboardingUser = { id: string; name?: string | null }

export type AutonomyInputs = {
  sources: PolicyContextSources
  context: PolicyContext | null
  eligible: EligibleConnections
}

export async function getAutonomyInputs(user: OnboardingUser): Promise<AutonomyInputs | null> {
  const [aiStatus, profileStatus, resumeGate, geography, objectives, connections, templates] = await Promise.all([
    getMyAiProcessingStatus(),
    getMyProfileStatus(),
    getMasterResumeGate(user.id),
    getGeographyStatus(user.id),
    getCareerObjectivesStatus(user.id),
    getToolConnectionsStatus(user.id),
    getTemplatesStatus(user.id),
  ])
  if (!aiStatus.ok || !profileStatus.ok || !resumeGate.ok || !geography.ok || !objectives.ok || !connections.ok || !templates.ok) {
    return null
  }
  const sources: PolicyContextSources = {
    holderName: user.name ?? null,
    aiConsent: toAiConsentState(aiStatus.value.state),
    profile: profileStatus.value,
    resumeGate: resumeGate.value,
    objectives: objectives.value,
    geography: geography.value,
    connections: connections.value,
    templates: templates.value,
  }
  return { sources, context: toPolicyContext(sources), eligible: eligibleActionConnectionsOf(connections.value) }
}

export type JourneyState = {
  progress: OnboardingProgress
  readiness: ReadinessInput
  agent: AgentStatus
}

export async function getJourneyState(user: OnboardingUser): Promise<JourneyState | null> {
  const [statuses, aiStatus, personaStatus, profileStatus, resumeGate, geography, objectives, connections, templates, agent] =
    await Promise.all([
      getMyConsentStatus(),
      getMyAiProcessingStatus(),
      getMyPersonaStatus(),
      getMyProfileStatus(),
      getMasterResumeGate(user.id),
      getGeographyStatus(user.id),
      getCareerObjectivesStatus(user.id),
      getToolConnectionsStatus(user.id),
      getTemplatesStatus(user.id),
      getAgentStatus(user.id),
    ])
  if (
    !statuses.ok ||
    !aiStatus.ok ||
    !personaStatus.ok ||
    !profileStatus.ok ||
    !resumeGate.ok ||
    !geography.ok ||
    !objectives.ok ||
    !connections.ok ||
    !templates.ok ||
    !agent.ok
  ) {
    return null
  }
  const aiConsent = toAiConsentState(aiStatus.value.state)
  const autonomy = await loadAutonomyRecords(user.id, {
    holderName: user.name ?? null,
    aiConsent,
    profile: profileStatus.value,
    resumeGate: resumeGate.value,
    objectives: objectives.value,
    geography: geography.value,
    connections: connections.value,
    templates: templates.value,
  })
  if (autonomy === null) return null
  const noticeStatus = statuses.value.find((status) => status.documentKind === BASE_NOTICE_DOCUMENT_KIND)
  const agreementStatus = statuses.value.find((status) => status.documentKind === AGREEMENT_DOCUMENT_KIND)
  const records: Omit<OnboardingRecordStates, "activation"> = {
    notice: toBaseNoticeState(noticeStatus?.state ?? "not_accepted"),
    aiConsent,
    persona: personaStatus.value.state,
    profile: profileStatus.value.state,
    validatedCv: resumeGate.value.state,
    geography: geography.value.state,
    careerObjectives: objectives.value.state,
    toolConnections: connections.value.state,
    autonomyBoundaries: autonomyStateOf(autonomy.delegation, templates.value, autonomy.policy),
    agreement: agreementStageStateOf(agreementStatus, getLegalDocumentForReview(AGREEMENT_DOCUMENT_KIND)),
  }
  return {
    progress: deriveOnboardingProgress({ ...records, activation: toActivationState(agent.value.state) }),
    readiness: toReadinessInput(
      records,
      {
        notice: noticeStatus,
        aiConsent: aiStatus.value,
        persona: personaStatus.value,
        profile: profileStatus.value,
        resumeGate: resumeGate.value,
        geography: geography.value,
        objectives: objectives.value,
        delegation: autonomy.delegation,
        policy: autonomy.policy,
        agreement: agreementStatus,
      },
      agent.value,
    ),
    agent: agent.value,
  }
}

export async function getOnboardingProgress(user: OnboardingUser): Promise<OnboardingProgress | null> {
  const journey = await getJourneyState(user)
  return journey?.progress ?? null
}

export async function redirectToStart(): Promise<never> {
  const session = await getCurrentSession()
  const locale = await getLocale()
  if (!session) return redirect({ href: AUTH_ROUTES.signIn, locale })
  const href = (await hasActivatedAgent(session.user.id)) ? WORKSPACE_ROUTES.overview : ONBOARDING_ROUTES.onboarding
  return redirect({ href, locale })
}

export async function requireCompletedOnboarding(): Promise<void> {
  const session = await getCurrentSession()
  const locale = await getLocale()
  if (!session) return redirect({ href: AUTH_ROUTES.signIn, locale })
  if (!(await hasActivatedAgent(session.user.id))) {
    return redirect({ href: ONBOARDING_ROUTES.onboarding, locale })
  }
}
