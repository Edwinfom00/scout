import "server-only"
import { getDb } from "@/db"
import { logPersonaChange, logPersonaChangeFailure } from "@/modules/agent-persona/server/persona-events"
import { createDrizzlePersonaRepository } from "@/modules/agent-persona/server/persona-repository"
import { createPersonaService, type PersonaService } from "@/modules/agent-persona/server/persona-service"

let service: PersonaService | undefined

export function getPersonaService(): PersonaService {
  service ??= createPersonaService({
    repository: createDrizzlePersonaRepository(getDb()),
    onChange: logPersonaChange,
    onChangeFailure: logPersonaChangeFailure,
  })
  return service
}
