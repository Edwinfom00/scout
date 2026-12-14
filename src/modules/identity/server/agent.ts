import "server-only"
import { getDb } from "@/db"
import { logAgentChange, logAgentChangeFailure } from "@/modules/identity/server/agent-events"
import { createDrizzleAgentRepository } from "@/modules/identity/server/agent-repository"
import { createAgentService, type AgentService } from "@/modules/identity/server/agent-service"

let service: AgentService | undefined

export function getAgentService(): AgentService {
  service ??= createAgentService({
    repository: createDrizzleAgentRepository(getDb()),
    onChange: logAgentChange,
    onChangeFailure: logAgentChangeFailure,
  })
  return service
}
