import { z } from "zod"
import type { PersonaField, PersonaIssue, PersonaIssues } from "@/modules/agent-persona/@types"
import {
  ACCENT_COLOR_KEYS,
  CONVERSATION_LANGUAGES,
  PERSONA_AVATAR_KEYS,
  PERSONALITY_PRESET_KEYS,
} from "@/modules/agent-persona/constants/catalog"
import { PERSONA_FIELDS, PERSONA_ISSUES } from "@/modules/agent-persona/constants/messages"
import { normalizePersonaName, personaNameIssue } from "@/modules/agent-persona/validators/persona-name"

function issue(code: PersonaIssue) {
  return { message: code }
}

export const personaChoicesSchema = z
  .object({
    displayName: z
      .string(issue("name_required"))
      .transform(normalizePersonaName)
      .superRefine((name, context) => {
        const nameIssue = personaNameIssue(name)
        if (nameIssue) context.addIssue({ code: "custom", message: nameIssue })
      }),
    avatarKey: z.enum(PERSONA_AVATAR_KEYS, issue("unknown_avatar")),
    accentColorKey: z.enum(ACCENT_COLOR_KEYS, issue("unknown_accent_color")),
    personalityPresetKey: z.enum(PERSONALITY_PRESET_KEYS, issue("unknown_personality")),
    conversationLanguage: z.enum(CONVERSATION_LANGUAGES, issue("unsupported_language")),
  })
  .strict()

export type PersonaChoicesInput = z.input<typeof personaChoicesSchema>

export type PersonaChoicesValues = z.output<typeof personaChoicesSchema>

function isPersonaField(value: unknown): value is PersonaField {
  return (PERSONA_FIELDS as readonly unknown[]).includes(value)
}

function isPersonaIssue(value: unknown): value is PersonaIssue {
  return (PERSONA_ISSUES as readonly unknown[]).includes(value)
}

export function toPersonaIssues(error: z.ZodError): PersonaIssues {
  const issues: PersonaIssues = {}
  for (const { path, message } of error.issues) {
    const field = path[0]
    if (isPersonaField(field) && isPersonaIssue(message) && issues[field] === undefined) {
      issues[field] = message
    }
  }
  return issues
}
