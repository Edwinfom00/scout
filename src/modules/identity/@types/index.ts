import type { ACCOUNT_MEDIA_KINDS, ACCOUNT_NAME_ERRORS } from "@/modules/identity/constants/account"
import type { AGENT_ERRORS, AGENT_STATES, AGENT_TRANSITION_REASONS } from "@/modules/identity/constants/agent"
import type { AUTH_ERROR_MESSAGES, AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"
import type { AUTH_STATUS } from "@/modules/identity/constants/routes"
import type { AUTH_FIELD_OPPORTUNITIES, AUTH_FIELD_SOURCES } from "@/modules/identity/constants/showcase"

type ValuesOf<T> = T[keyof T]

export type AuthErrorMessage = ValuesOf<typeof AUTH_ERROR_MESSAGES>

export type AuthValidationMessage = ValuesOf<typeof AUTH_VALIDATION_MESSAGES>

export type AuthStatus = ValuesOf<typeof AUTH_STATUS>

export type AuthResult = { ok: true } | { ok: false; message: AuthErrorMessage }

export type FieldSource = (typeof AUTH_FIELD_SOURCES)[number]

export type FieldOpportunity = (typeof AUTH_FIELD_OPPORTUNITIES)[number]

type Member<T extends readonly unknown[]> = T[number]

export type AgentState = Member<typeof AGENT_STATES>

export type AgentTransitionReason = Member<typeof AGENT_TRANSITION_REASONS>

export type AgentError = Member<typeof AGENT_ERRORS>

export type AgentResult<T> = { ok: true; value: T } | { ok: false; error: AgentError }

export type AgentSubject = { userId: string; sessionId: string | null }

export type AgentRecord = {
  id: string
  userId: string
  createdAt: Date
}

export type ReadinessEvidenceReference = { gate: string; reference: string }

export type ReadinessEvidence = {
  journeyVersion: string
  fingerprint: string
  references: readonly ReadinessEvidenceReference[]
}

export type AgentTransitionRecord = {
  id: string
  agentId: string
  userId: string
  position: number
  fromState: AgentState | null
  toState: AgentState
  reason: AgentTransitionReason
  evidence: ReadinessEvidence | null
  sessionId: string | null
  createdAt: Date
}

export type NewAgentTransition = Omit<AgentTransitionRecord, "id" | "createdAt">

export type AgentStatus =
  | { state: "not_provisioned"; agent: null; activation: null }
  | { state: AgentState; agent: AgentRecord; activation: AgentTransitionRecord | null }

export type AgentChange =
  | { type: "identity.agent_provisioned"; userId: string; agentId: string }
  | {
      type: "identity.agent_activated"
      userId: string
      agentId: string
      transitionId: string
      readinessFingerprint: string
    }

export type AgentChangeSink = (change: AgentChange) => void | Promise<void>

export type SignedInAccount = {
  name: string
  email: string
  image: string | null
  coverImage: string | null
  generatedAvatar: string
}

export type AccountMediaKind = Member<typeof ACCOUNT_MEDIA_KINDS>

export type AccountNameError = Member<typeof ACCOUNT_NAME_ERRORS>

export type AccountNameResult = { ok: true } | { ok: false; error: AccountNameError }
