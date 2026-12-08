"use server"

import type { PersonaResult, PersonaVersionRecord } from "@/modules/agent-persona/@types"
import { toPersonaSubject } from "@/modules/agent-persona/server/auth-contract"
import { getPersonaService } from "@/modules/agent-persona/server/persona"
import { getCurrentSession } from "@/modules/identity/server/queries"

export async function confirmPersona(input: unknown): Promise<PersonaResult<PersonaVersionRecord>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getPersonaService().confirm(toPersonaSubject(session), input)
}
