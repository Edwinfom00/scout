import "server-only"
import type { PersonaSubject } from "@/modules/agent-persona/@types"

export type PersonaAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toPersonaSubject(authSession: PersonaAuthSession): PersonaSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
