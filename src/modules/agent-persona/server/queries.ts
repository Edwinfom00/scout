import "server-only"
import { renderScoutAvatar, SCOUT_AVATARS } from "@/lib/avatars"
import type {
  PersonaCatalog,
  PersonaResult,
  PersonaStatus,
  PersonaVersionRecord,
} from "@/modules/agent-persona/@types"
import {
  ACCENT_COLOR_KEYS,
  ACCENT_PALETTE,
  CONVERSATION_LANGUAGES,
  CURRENT_INTRODUCTION_TEMPLATE,
  DEFAULT_PERSONA,
  PERSONA_AVATAR_KEYS,
  PERSONA_NAME_MAX_GRAPHEMES,
  PERSONALITY_PRESET_KEYS,
} from "@/modules/agent-persona/constants/catalog"
import { toPersonaSubject } from "@/modules/agent-persona/server/auth-contract"
import { getPersonaService } from "@/modules/agent-persona/server/persona"
import { getCurrentSession } from "@/modules/identity/server/queries"

let catalog: PersonaCatalog | undefined

export function getPersonaCatalog(): PersonaCatalog {
  catalog ??= {
    avatars: PERSONA_AVATAR_KEYS.map((key) => ({
      key,
      label: SCOUT_AVATARS[key].label,
      image: renderScoutAvatar({ key, size: 128 }).dataUri,
    })),
    accentColors: ACCENT_COLOR_KEYS.map((key) => ({ key, ...ACCENT_PALETTE[key] })),
    personalityPresets: PERSONALITY_PRESET_KEYS,
    conversationLanguages: CONVERSATION_LANGUAGES,
    introductionStatements: CURRENT_INTRODUCTION_TEMPLATE.statements,
    nameMaxLength: PERSONA_NAME_MAX_GRAPHEMES,
    defaults: DEFAULT_PERSONA,
  }
  return catalog
}

export async function getMyPersonaStatus(): Promise<PersonaResult<PersonaStatus>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getPersonaService().getStatus(toPersonaSubject(session).userId)
}

export async function getMyPersonaHistory(): Promise<PersonaResult<PersonaVersionRecord[]>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getPersonaService().history(toPersonaSubject(session).userId)
}
