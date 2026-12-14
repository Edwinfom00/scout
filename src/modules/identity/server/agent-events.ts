import "server-only"
import type { AgentChange, AgentChangeSink } from "@/modules/identity/@types"

export const logAgentChange: AgentChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logAgentChangeFailure(change: AgentChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "identity.agent_change.delivery_failed",
      change: change.type,
      agentId: change.agentId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
