import { describe, expect, it, vi } from "vitest"
import type {
  AgentRecord,
  AgentTransitionRecord,
  NewAgentTransition,
  ReadinessEvidence,
} from "@/modules/identity/@types"
import type { AgentRepository } from "@/modules/identity/server/agent-repository"
import { agentStatusOf, createAgentService } from "@/modules/identity/server/agent-service"

const SUBJECT = { userId: "user-1", sessionId: "session-1" }

const EVIDENCE: ReadinessEvidence = {
  journeyVersion: "1",
  fingerprint: "a".repeat(64),
  references: [{ gate: "agreement", reference: "0.1.0-draft:hash" }],
}

function createMemoryRepository() {
  const agents: AgentRecord[] = []
  const transitions: AgentTransitionRecord[] = []
  let ids = 0
  const repository: AgentRepository = {
    async findAgent(userId) {
      return agents.find((agent) => agent.userId === userId) ?? null
    },
    async insertAgent(userId) {
      if (agents.some((agent) => agent.userId === userId)) return null
      const agent = { id: `agent-${++ids}`, userId, createdAt: new Date(0) }
      agents.push(agent)
      return agent
    },
    async listTransitions(agentId) {
      return transitions.filter((transition) => transition.agentId === agentId)
    },
    async insertTransition(transition: NewAgentTransition) {
      const taken = transitions.some(
        (existing) => existing.agentId === transition.agentId && existing.position === transition.position,
      )
      if (taken) return null
      const recorded = { ...transition, id: `transition-${++ids}`, createdAt: new Date(0) }
      transitions.push(recorded)
      return recorded
    },
  }
  return { repository, agents, transitions }
}

describe("agentStatusOf", () => {
  it("reports an absent agent as not provisioned", () => {
    expect(agentStatusOf(null, [])).toEqual({ state: "not_provisioned", agent: null, activation: null })
  })

  it("treats an agent without transitions as provisioned", () => {
    const agent = { id: "agent-1", userId: "user-1", createdAt: new Date(0) }
    expect(agentStatusOf(agent, []).state).toBe("provisioned")
  })
})

describe("agent activation", () => {
  it("provisions the agent, then records the ready transition with its evidence", async () => {
    const memory = createMemoryRepository()
    const onChange = vi.fn()
    const service = createAgentService({ repository: memory.repository, onChange })

    const result = await service.activate(SUBJECT, EVIDENCE)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.state).toBe("ready")
    expect(memory.transitions.map((t) => [t.position, t.fromState, t.toState, t.reason])).toEqual([
      [1, null, "provisioned", "provisioned"],
      [2, "provisioned", "ready", "readiness_passed"],
    ])
    expect(result.value.activation?.evidence).toEqual(EVIDENCE)
    expect(result.value.activation?.sessionId).toBe("session-1")
    expect(onChange.mock.calls.map(([change]) => change.type)).toEqual([
      "identity.agent_provisioned",
      "identity.agent_activated",
    ])
  })

  it("is idempotent once the agent is ready", async () => {
    const memory = createMemoryRepository()
    const service = createAgentService({ repository: memory.repository })
    const first = await service.activate(SUBJECT, EVIDENCE)
    const second = await service.activate(SUBJECT, { ...EVIDENCE, fingerprint: "b".repeat(64) })

    expect(second).toEqual(first)
    expect(memory.transitions).toHaveLength(2)
  })

  it("refuses evidence without a fingerprint or references", async () => {
    const memory = createMemoryRepository()
    const service = createAgentService({ repository: memory.repository })

    expect(await service.activate(SUBJECT, { ...EVIDENCE, fingerprint: "short" })).toEqual({
      ok: false,
      error: "readiness_evidence_missing",
    })
    expect(await service.activate(SUBJECT, { ...EVIDENCE, references: [] })).toEqual({
      ok: false,
      error: "readiness_evidence_missing",
    })
    expect(memory.agents).toHaveLength(0)
  })

  it("refuses to activate an agent that is not provisioned", async () => {
    const memory = createMemoryRepository()
    const service = createAgentService({ repository: memory.repository })
    const agent = await memory.repository.insertAgent("user-1")
    await memory.repository.insertTransition({
      agentId: agent!.id,
      userId: "user-1",
      position: 1,
      fromState: null,
      toState: "suspended",
      reason: "provisioned",
      evidence: null,
      sessionId: null,
    })

    expect(await service.activate(SUBJECT, EVIDENCE)).toEqual({ ok: false, error: "agent_not_activatable" })
    expect(memory.transitions).toHaveLength(1)
  })

  it("returns the committed state when a concurrent activation wins the position", async () => {
    const memory = createMemoryRepository()
    const service = createAgentService({ repository: memory.repository })
    const insert = memory.repository.insertTransition
    memory.repository.insertTransition = async (transition) => {
      if (transition.toState === "ready") {
        await insert({ ...transition, sessionId: "other-session" })
        return null
      }
      return insert(transition)
    }

    const result = await service.activate(SUBJECT, EVIDENCE)

    expect(result.ok && result.value.state).toBe("ready")
    expect(result.ok && result.value.activation?.sessionId).toBe("other-session")
  })

  it("reports an unavailable store instead of throwing", async () => {
    const memory = createMemoryRepository()
    memory.repository.findAgent = async () => {
      throw new Error("down")
    }
    const service = createAgentService({ repository: memory.repository })

    expect(await service.activate(SUBJECT, EVIDENCE)).toEqual({ ok: false, error: "agent_store_unavailable" })
    expect(await service.getStatus("user-1")).toEqual({ ok: false, error: "agent_store_unavailable" })
  })

  it("keeps a failed event delivery from undoing the activation", async () => {
    const memory = createMemoryRepository()
    const onChangeFailure = vi.fn()
    const service = createAgentService({
      repository: memory.repository,
      onChange: () => {
        throw new Error("sink down")
      },
      onChangeFailure,
    })

    const result = await service.activate(SUBJECT, EVIDENCE)

    expect(result.ok && result.value.state).toBe("ready")
    expect(onChangeFailure).toHaveBeenCalledTimes(2)
  })
})
