"use server"

import type { PersonaError } from "@/modules/agent-persona/@types"
import { confirmPersona } from "@/modules/agent-persona/server/actions"
import type { ConnectionsResult, ConnectionsSubject } from "@/modules/connections/@types"
import { toConnectionsSubject } from "@/modules/connections/server/auth-contract"
import {
  authorizeToolConnectionForSubject,
  deferRemainingToolConnectionsForSubject,
  setAsideToolConnectionForSubject,
  verifyToolConnectionForSubject,
} from "@/modules/connections/server/connection-commands"
import {
  describeCatalogToolkits,
  getToolConnectionsStatus,
  searchToolCatalog,
} from "@/modules/connections/server/queries"
import type { ConsentError } from "@/modules/consent/@types"
import { acceptLegalDocument, recordAiProcessingDecision } from "@/modules/consent/server/actions"
import { getLegalDocumentForReview, getMyPrivateInferenceDecision } from "@/modules/consent/server/queries"
import type { DelegationSubject } from "@/modules/delegation/@types"
import { toDelegationSubject } from "@/modules/delegation/server/auth-contract"
import { generatePolicySchema } from "@/modules/delegation/validators/delegation"
import {
  approvePolicyForSubject,
  decideActionClassForSubject,
  generatePolicyForSubject,
  selectDelegationModeForSubject,
} from "@/modules/delegation/server/delegation-commands"
import { getDelegationStatus, getPolicyStatus } from "@/modules/delegation/server/queries"
import type { GeographySubject, PlaceSearchResult } from "@/modules/geography/@types"
import { toGeographySubject } from "@/modules/geography/server/auth-contract"
import { confirmGeographicTargetForSubject } from "@/modules/geography/server/geography-commands"
import { getGeographyStatus, searchGeographicPlaces, searchPlaces } from "@/modules/geography/server/queries"
import { activateAgentForSubject } from "@/modules/identity/server/agent-commands"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type { TargetingSubject } from "@/modules/targeting/@types"
import { toTargetingSubject } from "@/modules/targeting/server/auth-contract"
import { confirmCareerObjectivesForSubject } from "@/modules/targeting/server/targeting-commands"
import { suggestCareerObjectives } from "@/modules/targeting/server/objectives-assist"
import { getMyProfileStatus } from "@/modules/professional-profile/server/queries"
import type {
  AgreementStageResult,
  CareerObjectivesStageResult,
  ObjectivesAssistStageResult,
  CvImportDismissResult,
  CvImportReadStageResult,
  CvImportStageResult,
  EntryAssistResult,
  GeographyPlaceSearchStageResult,
  GeographyStageResult,
  SkillAssistResult,
  OnboardingError,
  OnboardingResult,
  PersonaStageError,
  PersonaStageResult,
  ProfileStageResult,
  ResumeApprovalStageResult,
  ResumeDownloadStageResult,
  ResumeGenerationStageResult,
  ResumeOverviewStageResult,
  ResumeRunAccessStageResult,
  ResumeVersionStageResult,
  ToolCatalogSearchStageResult,
  ToolConnectionsStageResult,
  AutonomyStageResult,
  TemplateStageResult,
  ToolConnectionVerifyStageResult,
  ActivationStageResult,
} from "@/modules/onboarding/@types"
import { AGREEMENT_DOCUMENT_KIND, BASE_NOTICE_DOCUMENT_KIND } from "@/modules/onboarding/constants/journey"
import { CONSENT_TO_AGREEMENT_ERRORS } from "@/modules/onboarding/server/agreement-stage"
import { CV_IMPORT_INFERENCE, PROFILE_ASSIST_INFERENCE } from "@/modules/onboarding/constants/messages"
import { CV_IMPORT_LIMITS } from "@/modules/professional-profile/constants/profile"
import { confirmProfile } from "@/modules/professional-profile/server/actions"
import {
  dismissProfileCvImport,
  getProfileCvImport,
  startProfileCvImport,
} from "@/modules/professional-profile/server/cv-import"
import { logAssistFailure } from "@/modules/professional-profile/server/profile-events"
import {
  proposeProfileEntryFromDescription,
  suggestProfileSkills,
} from "@/modules/professional-profile/server/profile-assist"
import {
  TARGETING_TO_STAGE_ERRORS,
  toCareerObjectivesStageView,
  toObjectivesAssistRequest,
} from "@/modules/onboarding/server/career-objectives-stage"
import { GEOGRAPHY_TO_STAGE_ERRORS, toGeographyStageView } from "@/modules/onboarding/server/geography-stage"
import { isStageUnlocked } from "@/modules/onboarding/server/onboarding-progress"
import { AGENT_TO_ACTIVATION_ERRORS, toActivationReceipt } from "@/modules/onboarding/server/activation-stage"
import { evaluateReadiness } from "@/modules/onboarding/server/readiness"
import {
  CONNECTIONS_TO_STAGE_ERRORS,
  catalogSlugsOf,
  toToolConnectionsStageView,
} from "@/modules/onboarding/server/tool-connections-stage"
import {
  DELEGATION_TO_STAGE_ERRORS,
  POLICY_TO_STAGE_ERRORS,
  TEMPLATES_TO_STAGE_ERRORS,
  toAutonomyStageView,
} from "@/modules/onboarding/server/autonomy-stage"
import {
  getAutonomyInputs,
  getJourneyState,
  getOnboardingProgress,
  type AutonomyInputs,
  type OnboardingUser,
} from "@/modules/onboarding/server/queries"
import type { TemplatesSubject } from "@/modules/templates/@types"
import { toTemplatesSubject } from "@/modules/templates/server/auth-contract"
import { confirmTemplateForSubject } from "@/modules/templates/server/template-commands"
import type { ResumeSubject } from "@/modules/resume/@types"
import { RESUME_ASSIST_INFERENCE } from "@/modules/resume/constants/resume"
import { toResumeSubject } from "@/modules/resume/server/auth-contract"
import {
  getMasterResumeDownload,
  getMasterResumeOverview,
  getMasterResumeRunAccess,
  getMasterResumeVersion,
} from "@/modules/resume/server/queries"
import {
  approveMasterResume,
  editMasterResume,
  requestMasterResumeGeneration,
  retryMasterResumeRender,
} from "@/modules/resume/server/resume"
import { acceptAgreementSchema } from "@/modules/onboarding/validators/accept-agreement"
import { acknowledgeNoticeSchema } from "@/modules/onboarding/validators/acknowledge-notice"
import { aiConsentDecisionSchema } from "@/modules/onboarding/validators/ai-consent-decision"

const CONSENT_TO_ONBOARDING_ERRORS: Record<ConsentError, OnboardingError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  document_unavailable: "notice_unavailable",
  version_not_current: "notice_changed",
  content_hash_mismatch: "notice_changed",
  acknowledgements_incomplete: "invalid_input",
  nothing_to_revoke: "invalid_input",
  consent_store_unavailable: "store_unavailable",
}

const PERSONA_TO_STAGE_ERRORS: Record<Exclude<PersonaError, "invalid_input">, Exclude<PersonaStageError, "invalid_input">> = {
  unauthenticated: "unauthenticated",
  persona_store_unavailable: "store_unavailable",
}

export async function acknowledgeBaseNotice(input: unknown): Promise<OnboardingResult> {
  const parsed = acknowledgeNoticeSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }

  const document = getLegalDocumentForReview(BASE_NOTICE_DOCUMENT_KIND)
  if (document === null) return { ok: false, error: "notice_unavailable" }

  const result = await acceptLegalDocument({
    documentKind: BASE_NOTICE_DOCUMENT_KIND,
    version: parsed.data.version,
    contentHash: parsed.data.contentHash,
    acknowledgedSectionIds: [...document.requiredAcknowledgements],
    affirmed: true,
  })

  if (!result.ok) return { ok: false, error: CONSENT_TO_ONBOARDING_ERRORS[result.error] }
  return { ok: true }
}

export async function recordAiConsentDecision(input: unknown): Promise<OnboardingResult> {
  const parsed = aiConsentDecisionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }

  const result = await recordAiProcessingDecision({
    noticeVersion: parsed.data.version,
    noticeContentHash: parsed.data.contentHash,
    decision: parsed.data.decision,
  })

  if (!result.ok) return { ok: false, error: CONSENT_TO_ONBOARDING_ERRORS[result.error] }
  return { ok: true }
}

export async function confirmAgentPersona(input: unknown): Promise<PersonaStageResult> {
  const result = await confirmPersona(input)
  if (result.ok) return { ok: true }
  if (result.error === "invalid_input") return { ok: false, error: "invalid_input", issues: result.issues }
  return { ok: false, error: PERSONA_TO_STAGE_ERRORS[result.error] }
}

export async function confirmProfessionalProfile(input: unknown): Promise<ProfileStageResult> {
  const result = await confirmProfile(input)
  if (result.ok) return { ok: true }
  if (result.error === "invalid_input") return { ok: false, error: "invalid_input", issues: result.issues }
  if (result.error === "unauthenticated") return { ok: false, error: "unauthenticated" }
  return { ok: false, error: "store_unavailable" }
}

type PrivateInferenceRequest = typeof PROFILE_ASSIST_INFERENCE | typeof CV_IMPORT_INFERENCE

async function privateInferenceSubject(
  request: PrivateInferenceRequest = PROFILE_ASSIST_INFERENCE,
): Promise<{ userId: string } | { error: "unauthenticated" | "consent_required" }> {
  const session = await getCurrentSession()
  if (!session) return { error: "unauthenticated" }
  const inference = await getMyPrivateInferenceDecision(request)
  if (!inference.allowed) {
    return { error: inference.reason === "unauthenticated" ? "unauthenticated" : "consent_required" }
  }
  return { userId: session.user.id }
}

export async function proposeProfileEntry(input: unknown): Promise<EntryAssistResult> {
  const subject = await privateInferenceSubject()
  if ("error" in subject) return { ok: false, error: subject.error }
  const result = await proposeProfileEntryFromDescription(subject.userId, input)
  if (!result.ok) return { ok: false, error: result.error }
  return { ok: true, proposal: result.value }
}

export async function suggestSkills(input: unknown): Promise<SkillAssistResult> {
  try {
    const subject = await privateInferenceSubject()
    if ("error" in subject) return { ok: false, error: subject.error }
    const result = await suggestProfileSkills(subject.userId, input)
    if (!result.ok) return { ok: false, error: result.error }
    return { ok: true, skills: result.value }
  } catch (error) {
    logAssistFailure(error)
    return { ok: false, error: "assist_unavailable" }
  }
}

export async function searchLocations(query: unknown): Promise<PlaceSearchResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return searchPlaces(query)
}

export async function startCvImport(formData: FormData): Promise<CvImportStageResult> {
  try {
    const subject = await privateInferenceSubject(CV_IMPORT_INFERENCE)
    if ("error" in subject) return { ok: false, error: subject.error }
    const file = formData.get("file")
    if (!(file instanceof File)) return { ok: false, error: "invalid_file" }
    if (file.size > CV_IMPORT_LIMITS.maxBytes) return { ok: false, error: "file_too_large" }
    const bytes = new Uint8Array(await file.arrayBuffer())
    const result = await startProfileCvImport(subject.userId, { name: file.name, bytes })
    if (!result.ok) return { ok: false, error: result.error }
    return { ok: true, job: result.value }
  } catch (error) {
    logAssistFailure(error)
    return { ok: false, error: "store_unavailable" }
  }
}

export async function getCvImport(): Promise<CvImportReadStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const result = await getProfileCvImport(session.user.id)
  if (!result.ok) return { ok: false, error: result.error }
  return { ok: true, job: result.value }
}

export async function dismissCvImport(): Promise<CvImportDismissResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return dismissProfileCvImport(session.user.id)
}

type ResumeStageGate = { subject: ResumeSubject } | { error: "unauthenticated" | "stage_locked" | "store_unavailable" }

async function resumeStageSubject(): Promise<ResumeStageGate> {
  const session = await getCurrentSession()
  if (!session) return { error: "unauthenticated" }
  const progress = await getOnboardingProgress(session.user)
  if (progress === null) return { error: "store_unavailable" }
  if (!isStageUnlocked(progress, "validated_cv")) return { error: "stage_locked" }
  return { subject: toResumeSubject(session) }
}

function requestsAssistance(input: unknown) {
  return typeof input === "object" && input !== null && (input as { assistance?: unknown }).assistance === "ai"
}

export async function generateMasterResume(input: unknown): Promise<ResumeGenerationStageResult> {
  const gate = await resumeStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  if (requestsAssistance(input)) {
    const inference = await getMyPrivateInferenceDecision(RESUME_ASSIST_INFERENCE)
    if (!inference.allowed) {
      return { ok: false, error: inference.reason === "unauthenticated" ? "unauthenticated" : "consent_required" }
    }
  }
  return requestMasterResumeGeneration(gate.subject, input)
}

export async function editMasterResumeVersion(input: unknown): Promise<ResumeVersionStageResult> {
  const gate = await resumeStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  return editMasterResume(gate.subject, input)
}

export async function retryMasterResumeRendering(input: unknown): Promise<ResumeVersionStageResult> {
  const gate = await resumeStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  return retryMasterResumeRender(gate.subject, input)
}

export async function approveMasterResumeVersion(input: unknown): Promise<ResumeApprovalStageResult> {
  const gate = await resumeStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  return approveMasterResume(gate.subject, input)
}

export async function getMasterResume(): Promise<ResumeOverviewStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getMasterResumeOverview(session.user.id)
}

export async function getMasterResumeVersionDetail(input: unknown): Promise<ResumeVersionStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getMasterResumeVersion(session.user.id, input)
}

export async function getMasterResumeDownloadLink(input: unknown): Promise<ResumeDownloadStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getMasterResumeDownload(session.user.id, input)
}

export async function getMasterResumeGenerationAccess(input: unknown): Promise<ResumeRunAccessStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const result = await getMasterResumeRunAccess(session.user.id, input)
  if (!result.ok) return result
  return { ok: true, value: { runId: result.value.runId, accessToken: result.value.accessToken, expiresAt: result.value.expiresAt } }
}

type GeographyStageGate = { subject: GeographySubject } | { error: "unauthenticated" | "stage_locked" | "store_unavailable" }

async function geographyStageSubject(): Promise<GeographyStageGate> {
  const session = await getCurrentSession()
  if (!session) return { error: "unauthenticated" }
  const progress = await getOnboardingProgress(session.user)
  if (progress === null) return { error: "store_unavailable" }
  if (!isStageUnlocked(progress, "geography")) return { error: "stage_locked" }
  return { subject: toGeographySubject(session) }
}

export async function getGeographyStage(): Promise<GeographyStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const status = await getGeographyStatus(session.user.id)
  if (!status.ok) {
    if (status.error === "invalid_input") return { ok: false, error: "invalid_input", issues: status.issues }
    return { ok: false, error: GEOGRAPHY_TO_STAGE_ERRORS[status.error] }
  }
  return { ok: true, value: toGeographyStageView(status.value) }
}

export async function searchGeographyPlaces(input: unknown): Promise<GeographyPlaceSearchStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return searchGeographicPlaces(input)
}

export async function confirmGeographyStage(input: unknown): Promise<GeographyStageResult> {
  const gate = await geographyStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await confirmGeographicTargetForSubject(gate.subject, input)
  if (!result.ok) {
    if (result.error === "invalid_input") return { ok: false, error: "invalid_input", issues: result.issues }
    return { ok: false, error: GEOGRAPHY_TO_STAGE_ERRORS[result.error] }
  }
  return { ok: true, value: toGeographyStageView({ state: "confirmed", current: result.value }) }
}

type CareerObjectivesStageGate =
  | { subject: TargetingSubject }
  | { error: "unauthenticated" | "stage_locked" | "store_unavailable" }

async function careerObjectivesStageSubject(): Promise<CareerObjectivesStageGate> {
  const session = await getCurrentSession()
  if (!session) return { error: "unauthenticated" }
  const progress = await getOnboardingProgress(session.user)
  if (progress === null) return { error: "store_unavailable" }
  if (!isStageUnlocked(progress, "career_objectives")) return { error: "stage_locked" }
  return { subject: toTargetingSubject(session) }
}

export async function confirmCareerObjectivesStage(input: unknown): Promise<CareerObjectivesStageResult> {
  const gate = await careerObjectivesStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await confirmCareerObjectivesForSubject(gate.subject, input)
  if (!result.ok) {
    if (result.error === "invalid_input") return { ok: false, error: "invalid_input", issues: result.issues }
    return { ok: false, error: TARGETING_TO_STAGE_ERRORS[result.error] }
  }
  return { ok: true, value: toCareerObjectivesStageView({ state: "confirmed", current: result.value }) }
}

export async function suggestCareerObjectivesStage(input: unknown): Promise<ObjectivesAssistStageResult> {
  try {
    const subject = await privateInferenceSubject()
    if ("error" in subject) return { ok: false, error: subject.error }
    const profile = await getMyProfileStatus()
    if (!profile.ok || profile.value.state !== "confirmed") return { ok: false, error: "nothing_found" }
    const request = toObjectivesAssistRequest(profile.value.current.facts, input)
    if (request === null) return { ok: false, error: "invalid_input" }
    return await suggestCareerObjectives(subject.userId, request)
  } catch (error) {
    logAssistFailure(error)
    return { ok: false, error: "assist_unavailable" }
  }
}

type ToolConnectionsStageGate =
  | { subject: ConnectionsSubject }
  | { error: "unauthenticated" | "stage_locked" | "store_unavailable" }

async function toolConnectionsStageSubject(): Promise<ToolConnectionsStageGate> {
  const session = await getCurrentSession()
  if (!session) return { error: "unauthenticated" }
  const progress = await getOnboardingProgress(session.user)
  if (progress === null) return { error: "store_unavailable" }
  if (!isStageUnlocked(progress, "tool_connections")) return { error: "stage_locked" }
  return { subject: toConnectionsSubject(session) }
}

async function toolConnectionsView(
  subject: ConnectionsSubject,
  outcome: ConnectionsResult<unknown>,
): Promise<ToolConnectionsStageResult> {
  if (!outcome.ok) return { ok: false, error: CONNECTIONS_TO_STAGE_ERRORS[outcome.error] }
  const status = await getToolConnectionsStatus(subject.userId)
  if (!status.ok) return { ok: false, error: CONNECTIONS_TO_STAGE_ERRORS[status.error] }
  const catalog = await describeCatalogToolkits(catalogSlugsOf(status.value))
  return { ok: true, value: toToolConnectionsStageView(status.value, catalog) }
}

export async function authorizeToolConnectionStage(input: unknown): Promise<ToolConnectionsStageResult> {
  const gate = await toolConnectionsStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  return toolConnectionsView(gate.subject, await authorizeToolConnectionForSubject(gate.subject, input))
}

export async function setAsideToolConnectionStage(input: unknown): Promise<ToolConnectionsStageResult> {
  const gate = await toolConnectionsStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  return toolConnectionsView(gate.subject, await setAsideToolConnectionForSubject(gate.subject, input))
}

export async function deferRemainingToolConnectionsStage(): Promise<ToolConnectionsStageResult> {
  const gate = await toolConnectionsStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  return toolConnectionsView(gate.subject, await deferRemainingToolConnectionsForSubject(gate.subject))
}

export async function verifyToolConnectionStage(input: unknown): Promise<ToolConnectionVerifyStageResult> {
  const gate = await toolConnectionsStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const check = await verifyToolConnectionForSubject(gate.subject, input)
  if (!check.ok) return { ok: false, error: CONNECTIONS_TO_STAGE_ERRORS[check.error] }
  const view = await toolConnectionsView(gate.subject, check)
  if (!view.ok) return view
  return { ok: true, value: { check: check.value, view: view.value } }
}

export async function getToolConnectionsStage(): Promise<ToolConnectionsStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const subject = toConnectionsSubject(session)
  return toolConnectionsView(subject, { ok: true, value: null })
}

export async function searchToolCatalogStage(input: unknown): Promise<ToolCatalogSearchStageResult> {
  const gate = await toolConnectionsStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await searchToolCatalog(input)
  if (!result.ok) return { ok: false, error: CONNECTIONS_TO_STAGE_ERRORS[result.error] }
  return { ok: true, value: result.value }
}

type AutonomyStageGate =
  | { user: OnboardingUser; delegation: DelegationSubject; templates: TemplatesSubject; inputs: AutonomyInputs }
  | { error: "unauthenticated" | "stage_locked" | "store_unavailable" }

async function autonomyStageSubject(): Promise<AutonomyStageGate> {
  const session = await getCurrentSession()
  if (!session) return { error: "unauthenticated" }
  const [progress, inputs] = await Promise.all([getOnboardingProgress(session.user), getAutonomyInputs(session.user)])
  if (progress === null || inputs === null) return { error: "store_unavailable" }
  if (!isStageUnlocked(progress, "autonomy_boundaries")) return { error: "stage_locked" }
  return { user: session.user, delegation: toDelegationSubject(session), templates: toTemplatesSubject(session), inputs }
}

async function autonomyView(user: OnboardingUser): Promise<AutonomyStageResult> {
  const inputs = await getAutonomyInputs(user)
  if (inputs === null) return { ok: false, error: "store_unavailable" }
  const [delegation, policy] = await Promise.all([
    getDelegationStatus(user.id, inputs.eligible),
    getPolicyStatus(user.id, inputs.context, inputs.eligible),
  ])
  if (!delegation.ok) return { ok: false, error: DELEGATION_TO_STAGE_ERRORS[delegation.error] }
  if (!policy.ok) return { ok: false, error: POLICY_TO_STAGE_ERRORS[policy.error] }
  return { ok: true, value: toAutonomyStageView(delegation.value, inputs.sources.templates, policy.value) }
}

export async function selectDelegationModeStage(input: unknown): Promise<AutonomyStageResult> {
  const gate = await autonomyStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await selectDelegationModeForSubject(gate.delegation, input, gate.inputs.eligible)
  if (!result.ok) return { ok: false, error: DELEGATION_TO_STAGE_ERRORS[result.error] }
  return autonomyView(gate.user)
}

export async function decideActionClassStage(input: unknown): Promise<AutonomyStageResult> {
  const gate = await autonomyStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await decideActionClassForSubject(gate.delegation, input, gate.inputs.eligible)
  if (!result.ok) return { ok: false, error: DELEGATION_TO_STAGE_ERRORS[result.error] }
  return autonomyView(gate.user)
}

export async function generatePolicyStage(input: unknown): Promise<AutonomyStageResult> {
  const gate = await autonomyStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const parsed = generatePolicySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }
  const language = parsed.data.language
  const result = await generatePolicyForSubject(gate.delegation, gate.inputs.context, gate.inputs.eligible, language)
  if (!result.ok) return { ok: false, error: POLICY_TO_STAGE_ERRORS[result.error] }
  return autonomyView(gate.user)
}

export async function approvePolicyStage(input: unknown): Promise<AutonomyStageResult> {
  const gate = await autonomyStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await approvePolicyForSubject(gate.delegation, input, gate.inputs.context, gate.inputs.eligible)
  if (!result.ok) return { ok: false, error: POLICY_TO_STAGE_ERRORS[result.error] }
  return autonomyView(gate.user)
}

export async function confirmTemplateStage(input: unknown): Promise<TemplateStageResult> {
  const gate = await autonomyStageSubject()
  if ("error" in gate) return { ok: false, error: gate.error }
  const result = await confirmTemplateForSubject(gate.templates, input)
  if (!result.ok) {
    if (result.error === "invalid_input") return result
    return { ok: false, error: TEMPLATES_TO_STAGE_ERRORS[result.error] }
  }
  const view = await autonomyView(gate.user)
  if (view.ok) return view
  return { ok: false, error: view.error === "invalid_input" ? "store_unavailable" : view.error }
}

export async function acceptDelegationAgreement(input: unknown): Promise<AgreementStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const progress = await getOnboardingProgress(session.user)
  if (progress === null) return { ok: false, error: "store_unavailable" }
  if (!isStageUnlocked(progress, "agreement")) return { ok: false, error: "stage_locked" }

  const parsed = acceptAgreementSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }

  const result = await acceptLegalDocument({
    documentKind: AGREEMENT_DOCUMENT_KIND,
    version: parsed.data.version,
    contentHash: parsed.data.contentHash,
    acknowledgedSectionIds: parsed.data.acknowledgedSectionIds,
    affirmed: true,
  })

  if (!result.ok) return { ok: false, error: CONSENT_TO_AGREEMENT_ERRORS[result.error] }
  return { ok: true }
}

export async function activateAgent(): Promise<ActivationStageResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const journey = await getJourneyState(session.user)
  if (journey === null) return { ok: false, error: "store_unavailable" }
  if (!isStageUnlocked(journey.progress, "activation")) return { ok: false, error: "stage_locked" }

  const decision = evaluateReadiness(journey.readiness)
  if (decision.status !== "ready") return { ok: false, error: "not_ready", reasons: decision.reasons }

  const result = await activateAgentForSubject(
    { userId: session.user.id, sessionId: session.session.id },
    { journeyVersion: journey.readiness.journeyVersion, fingerprint: decision.fingerprint, references: decision.references },
  )
  if (!result.ok) return { ok: false, error: AGENT_TO_ACTIVATION_ERRORS[result.error] }

  const receipt = toActivationReceipt(result.value)
  if (receipt === null) return { ok: false, error: "store_unavailable" }
  return { ok: true, receipt }
}
