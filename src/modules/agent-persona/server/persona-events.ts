import "server-only"
import type { PersonaChange, PersonaChangeSink } from "@/modules/agent-persona/@types"

export const logPersonaChange: PersonaChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logPersonaChangeFailure(change: PersonaChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "agent_persona.change.delivery_failed",
      change: change.type,
      recordId: change.personaVersionId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
