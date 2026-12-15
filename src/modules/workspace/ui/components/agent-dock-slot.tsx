import { getAgentDockIdentity } from "@/modules/workspace/server/queries"
import { AgentDock } from "@/modules/workspace/ui/components/agent-dock"

export async function AgentDockSlot() {
  const agent = await getAgentDockIdentity()
  return agent ? <AgentDock agent={agent} /> : null
}
