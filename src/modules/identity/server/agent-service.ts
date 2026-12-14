import "server-only"
import type {
  AgentChange,
  AgentChangeSink,
  AgentRecord,
  AgentResult,
  AgentState,
  AgentStatus,
  AgentSubject,
  AgentTransitionRecord,
  ReadinessEvidence,
} from "@/modules/identity/@types"
import { ACTIVATABLE_AGENT_STATES } from "@/modules/identity/constants/agent"
import type { AgentRepository } from "@/modules/identity/server/agent-repository"

export type AgentServiceOptions = {
  repository: AgentRepository
  onChange?: AgentChangeSink
  onChangeFailure?: (change: AgentChange, error: unknown) => void
}

type AgentHistory = { agent: AgentRecord; transitions: AgentTransitionRecord[] }

const FINGERPRINT = /^[0-9a-f]{64}$/

export function agentStatusOf(agent: AgentRecord | null, transitions: readonly AgentTransitionRecord[]): AgentStatus {
  if (agent === null) return { state: "not_provisioned", agent: null, activation: null }
  const ordered = [...transitions].sort((a, b) => a.position - b.position)
  const state: AgentState = ordered.at(-1)?.toState ?? "provisioned"
  const activation = ordered.findLast((transition) => transition.reason === "readiness_passed") ?? null
  return { state, agent, activation }
}

export function isReadinessEvidence(evidence: ReadinessEvidence): boolean {
  return FINGERPRINT.test(evidence.fingerprint) && evidence.journeyVersion.length > 0 && evidence.references.length > 0
}

function isActivatable(state: AgentState) {
  return (ACTIVATABLE_AGENT_STATES as readonly AgentState[]).includes(state)
}

export function createAgentService({
  repository,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: AgentServiceOptions) {
  async function publish(change: AgentChange) {
    try {
      await onChange(change)
    } catch (error) {
      onChangeFailure(change, error)
    }
  }

  async function loadHistory(userId: string): Promise<AgentHistory | null> {
    const agent = await repository.findAgent(userId)
    if (agent === null) return null
    const transitions = await repository.listTransitions(agent.id)
    return { agent, transitions: [...transitions].sort((a, b) => a.position - b.position) }
  }

  async function provision(subject: AgentSubject): Promise<AgentHistory> {
    const agent = (await repository.findAgent(subject.userId)) ?? (await repository.insertAgent(subject.userId))
    const history = agent ? { agent, transitions: await repository.listTransitions(agent.id) } : await loadHistory(subject.userId)
    if (history === null) throw new Error("Agent could not be provisioned")
    if (history.transitions.length > 0) return history

    const recorded = await repository.insertTransition({
      agentId: history.agent.id,
      userId: subject.userId,
      position: 1,
      fromState: null,
      toState: "provisioned",
      reason: "provisioned",
      evidence: null,
      sessionId: subject.sessionId,
    })
    if (recorded === null) {
      const reloaded = await loadHistory(subject.userId)
      if (reloaded === null) throw new Error("Agent could not be provisioned")
      return reloaded
    }
    await publish({ type: "identity.agent_provisioned", userId: subject.userId, agentId: history.agent.id })
    return { agent: history.agent, transitions: [recorded] }
  }

  async function getStatus(userId: string): Promise<AgentResult<AgentStatus>> {
    try {
      const history = await loadHistory(userId)
      return { ok: true, value: history ? agentStatusOf(history.agent, history.transitions) : agentStatusOf(null, []) }
    } catch {
      return { ok: false, error: "agent_store_unavailable" }
    }
  }

  async function activate(subject: AgentSubject, evidence: ReadinessEvidence): Promise<AgentResult<AgentStatus>> {
    if (!isReadinessEvidence(evidence)) return { ok: false, error: "readiness_evidence_missing" }

    let history: AgentHistory
    try {
      history = await provision(subject)
    } catch {
      return { ok: false, error: "agent_store_unavailable" }
    }

    const status = agentStatusOf(history.agent, history.transitions)
    if (status.state === "ready") return { ok: true, value: status }
    if (status.state === "not_provisioned" || !isActivatable(status.state)) {
      return { ok: false, error: "agent_not_activatable" }
    }

    let recorded: AgentTransitionRecord | null
    try {
      recorded = await repository.insertTransition({
        agentId: history.agent.id,
        userId: subject.userId,
        position: (history.transitions.at(-1)?.position ?? 0) + 1,
        fromState: status.state,
        toState: "ready",
        reason: "readiness_passed",
        evidence,
        sessionId: subject.sessionId,
      })
    } catch {
      return { ok: false, error: "agent_store_unavailable" }
    }

    if (recorded === null) {
      const current = await getStatus(subject.userId)
      if (current.ok && current.value.state === "ready") return current
      return { ok: false, error: "agent_store_unavailable" }
    }

    await publish({
      type: "identity.agent_activated",
      userId: subject.userId,
      agentId: history.agent.id,
      transitionId: recorded.id,
      readinessFingerprint: evidence.fingerprint,
    })

    return { ok: true, value: agentStatusOf(history.agent, [...history.transitions, recorded]) }
  }

  return { getStatus, activate }
}

export type AgentService = ReturnType<typeof createAgentService>
