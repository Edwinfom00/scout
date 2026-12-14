import "server-only"
import type { PersonaStatus } from "@/modules/agent-persona/@types"
import type { AiProcessingConsentStatus, LegalConsentStatus } from "@/modules/consent/@types"
import type { DelegationStatus, PolicyStatus } from "@/modules/delegation/@types"
import type { GeographyStatus } from "@/modules/geography/@types"
import type { AgentError, AgentStatus } from "@/modules/identity/@types"
import type {
  ActivationOverview,
  ActivationReceipt,
  ActivationStageError,
  ActivationStageState,
  OnboardingRecordStates,
  ReadinessAgentState,
  ReadinessDecision,
  ReadinessGate,
  ReadinessInput,
} from "@/modules/onboarding/@types"
import { ONBOARDING_JOURNEY_VERSION } from "@/modules/onboarding/constants/journey"
import type { ProfileStatus } from "@/modules/professional-profile/@types"
import type { ResumeGate } from "@/modules/resume/@types"
import type { CareerObjectivesStatus } from "@/modules/targeting/@types"

export type ReadinessSources = {
  notice: LegalConsentStatus | undefined
  aiConsent: AiProcessingConsentStatus
  persona: PersonaStatus
  profile: ProfileStatus
  resumeGate: ResumeGate
  geography: GeographyStatus
  objectives: CareerObjectivesStatus
  delegation: DelegationStatus
  policy: PolicyStatus
  agreement: LegalConsentStatus | undefined
}

export const AGENT_TO_ACTIVATION_ERRORS: Record<AgentError, ActivationStageError> = {
  unauthenticated: "unauthenticated",
  agent_store_unavailable: "store_unavailable",
  agent_not_activatable: "agent_unavailable",
  readiness_evidence_missing: "not_ready",
}

const ACTIVATED_AGENT_STATES: readonly ReadinessAgentState[] = ["ready", "paused", "suspended"]

export function toActivationState(agentState: ReadinessAgentState): ActivationStageState {
  return ACTIVATED_AGENT_STATES.includes(agentState) ? "active" : "not_activated"
}

function acceptanceReference(status: LegalConsentStatus | undefined) {
  const acceptance = status?.acceptance
  if (!acceptance || acceptance.revocation) return undefined
  return `${acceptance.documentVersion}:${acceptance.contentHash}`
}

export function readinessReferencesFrom(sources: ReadinessSources): Partial<Record<ReadinessGate, string>> {
  const approval = sources.resumeGate.approval
  const mode = sources.delegation.mode
  const policyApproval = sources.policy.approval
  return {
    base_notice: acceptanceReference(sources.notice),
    ai_consent: sources.aiConsent.decision?.id,
    persona: sources.persona.current?.id,
    professional_profile: sources.profile.current?.id,
    validated_cv: approval ? `${approval.resumeVersionId}:${approval.contentHash}` : undefined,
    geography: sources.geography.current?.id,
    career_objectives: sources.objectives.current?.id,
    delegation_mode: mode ? `${mode.id}:${mode.mode}` : undefined,
    delegation_policy: policyApproval ? `${policyApproval.policyVersionId}:${policyApproval.contentHash}` : undefined,
    agreement: acceptanceReference(sources.agreement),
  }
}

export function toReadinessInput(
  records: Omit<OnboardingRecordStates, "activation">,
  sources: ReadinessSources,
  agent: AgentStatus,
): ReadinessInput {
  return {
    journeyVersion: ONBOARDING_JOURNEY_VERSION,
    records,
    modeSelected: sources.delegation.mode !== null,
    agentState: agent.state,
    references: readinessReferencesFrom(sources),
  }
}

export function toActivationReceipt(agent: AgentStatus): ActivationReceipt | null {
  const activation = agent.activation
  if (!activation?.evidence) return null
  return { activatedAt: activation.createdAt, fingerprint: activation.evidence.fingerprint }
}

export function toActivationOverview(
  decision: ReadinessDecision,
  agent: AgentStatus,
  sources: Pick<ReadinessSources, "delegation" | "agreement">,
): ActivationOverview {
  return {
    state: toActivationState(agent.state),
    status: decision.status,
    gates: decision.gates,
    mode: sources.delegation.mode?.mode ?? null,
    agreementIsDraft: sources.agreement?.acceptance?.documentStatus === "draft",
    receipt: toActivationReceipt(agent),
  }
}
