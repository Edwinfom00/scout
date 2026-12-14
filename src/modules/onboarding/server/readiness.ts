import "server-only"
import { createHash } from "node:crypto"
import type { ReadinessEvidenceReference } from "@/modules/identity/@types"
import type {
  OnboardingStageKey,
  ReadinessDecision,
  ReadinessGate,
  ReadinessGateResult,
  ReadinessInput,
  ReadinessReason,
} from "@/modules/onboarding/@types"
import { READINESS_GATES } from "@/modules/onboarding/constants/readiness"

type GateRule = {
  stage: OnboardingStageKey | null
  unproven: ReadinessReason
  requiresProof: boolean
  check: (input: ReadinessInput) => ReadinessReason | null
}

const GATE_RULES: Record<ReadinessGate, GateRule> = {
  base_notice: {
    stage: "account_and_notices",
    unproven: "notice_not_acknowledged",
    requiresProof: true,
    check: ({ records }) => (records.notice === "acknowledged" ? null : "notice_not_acknowledged"),
  },
  ai_consent: {
    stage: "ai_consent",
    unproven: "ai_consent_not_decided",
    requiresProof: true,
    check: ({ records }) => {
      if (records.aiConsent === "granted") return null
      if (records.aiConsent === "declined") return "ai_consent_declined"
      return "ai_consent_not_decided"
    },
  },
  persona: {
    stage: "persona",
    unproven: "persona_not_confirmed",
    requiresProof: true,
    check: ({ records }) => (records.persona === "confirmed" ? null : "persona_not_confirmed"),
  },
  professional_profile: {
    stage: "professional_knowledge",
    unproven: "profile_not_confirmed",
    requiresProof: true,
    check: ({ records }) => (records.profile === "confirmed" ? null : "profile_not_confirmed"),
  },
  validated_cv: {
    stage: "validated_cv",
    unproven: "cv_not_approved",
    requiresProof: true,
    check: ({ records }) => {
      if (records.validatedCv === "approved") return null
      if (records.validatedCv === "invalidated") return "cv_invalidated"
      return "cv_not_approved"
    },
  },
  geography: {
    stage: "geography",
    unproven: "geography_not_confirmed",
    requiresProof: true,
    check: ({ records }) => (records.geography === "confirmed" ? null : "geography_not_confirmed"),
  },
  career_objectives: {
    stage: "career_objectives",
    unproven: "objectives_not_confirmed",
    requiresProof: true,
    check: ({ records }) => (records.careerObjectives === "confirmed" ? null : "objectives_not_confirmed"),
  },
  tool_connections: {
    stage: "tool_connections",
    unproven: "connections_not_decided",
    requiresProof: false,
    check: ({ records }) => (records.toolConnections === "decided" ? null : "connections_not_decided"),
  },
  delegation_mode: {
    stage: "autonomy_boundaries",
    unproven: "mode_not_selected",
    requiresProof: true,
    check: ({ modeSelected }) => (modeSelected ? null : "mode_not_selected"),
  },
  delegation_policy: {
    stage: "autonomy_boundaries",
    unproven: "policy_not_approved",
    requiresProof: true,
    check: ({ records }) => {
      if (records.autonomyBoundaries === "policy_approved") return null
      if (records.autonomyBoundaries === "policy_invalidated") return "policy_outdated"
      return "policy_not_approved"
    },
  },
  agreement: {
    stage: "agreement",
    unproven: "agreement_not_accepted",
    requiresProof: true,
    check: ({ records }) => {
      if (records.agreement === "accepted") return null
      if (records.agreement === "unavailable") return "agreement_unavailable"
      if (records.agreement === "reconsent_required") return "agreement_reconsent_required"
      return "agreement_not_accepted"
    },
  },
  agent: {
    stage: null,
    unproven: "agent_unavailable",
    requiresProof: false,
    check: ({ agentState }) =>
      agentState === "not_provisioned" || agentState === "provisioned" || agentState === "ready"
        ? null
        : "agent_unavailable",
  },
}

function evaluateGate(gate: ReadinessGate, input: ReadinessInput): ReadinessGateResult {
  const rule = GATE_RULES[gate]
  const failed = rule.check(input)
  const unproven = failed === null && rule.requiresProof && !input.references[gate]
  const reason = failed ?? (unproven ? rule.unproven : null)
  return { gate, passed: reason === null, reason, stage: rule.stage }
}

export function readinessReferencesOf(input: Pick<ReadinessInput, "references">): ReadinessEvidenceReference[] {
  return READINESS_GATES.flatMap((gate) => {
    const reference = input.references[gate]
    return reference ? [{ gate, reference }] : []
  })
}

export function readinessFingerprint(journeyVersion: string, references: readonly ReadinessEvidenceReference[]) {
  return createHash("sha256")
    .update(JSON.stringify([journeyVersion, references.map(({ gate, reference }) => [gate, reference])]), "utf8")
    .digest("hex")
}

export function evaluateReadiness(input: ReadinessInput): ReadinessDecision {
  const gates = READINESS_GATES.map((gate) => evaluateGate(gate, input))
  const references = readinessReferencesOf(input)
  const reasons = gates.flatMap((gate) => (gate.reason === null ? [] : [gate.reason]))
  if (reasons.length > 0) return { status: "not_ready", gates, reasons, fingerprint: null, references }
  return {
    status: "ready",
    gates,
    reasons: [],
    fingerprint: readinessFingerprint(input.journeyVersion, references),
    references,
  }
}
