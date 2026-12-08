import type {
  ACCENT_COLOR_KEYS,
  ACCENT_PALETTE,
  CONVERSATION_LANGUAGES,
  DEFAULT_PERSONA,
  INTRODUCTION_STATEMENTS,
  PERSONA_AVATAR_KEYS,
  PERSONA_CREATORS,
  PERSONALITY_PRESET_KEYS,
} from "@/modules/agent-persona/constants/catalog"
import type { PERSONA_ERRORS, PERSONA_FIELDS, PERSONA_ISSUES } from "@/modules/agent-persona/constants/messages"

type Member<T extends readonly unknown[]> = T[number]

export type PersonaAvatarKey = Member<typeof PERSONA_AVATAR_KEYS>

export type AccentColorKey = Member<typeof ACCENT_COLOR_KEYS>

export type PersonalityPresetKey = Member<typeof PERSONALITY_PRESET_KEYS>

export type ConversationLanguage = Member<typeof CONVERSATION_LANGUAGES>

export type IntroductionStatement = Member<typeof INTRODUCTION_STATEMENTS>

export type PersonaCreator = Member<typeof PERSONA_CREATORS>

export type PersonaField = Member<typeof PERSONA_FIELDS>

export type PersonaIssue = Member<typeof PERSONA_ISSUES>

export type PersonaError = Member<typeof PERSONA_ERRORS>

export type PersonaIssues = Partial<Record<PersonaField, PersonaIssue>>

export type PersonaFailure =
  | { ok: false; error: "invalid_input"; issues: PersonaIssues }
  | { ok: false; error: Exclude<PersonaError, "invalid_input"> }

export type PersonaResult<T> = { ok: true; value: T } | PersonaFailure

export type PersonaChoices = {
  displayName: string
  avatarKey: PersonaAvatarKey
  accentColorKey: AccentColorKey
  personalityPresetKey: PersonalityPresetKey
  conversationLanguage: ConversationLanguage
}

export type PersonaSubject = {
  userId: string
  sessionId: string | null
}

export type NewPersonaVersion = PersonaChoices & {
  userId: string
  version: number
  personalityPresetVersion: number
  introductionTemplateKey: string
  introductionTemplateVersion: number
  createdBy: PersonaCreator
  sessionId: string | null
}

export type PersonaVersionRecord = Omit<NewPersonaVersion, keyof PersonaChoices> & {
  id: string
  sequence: number
  displayName: string
  avatarKey: string
  accentColorKey: string
  personalityPresetKey: string
  conversationLanguage: string
  createdAt: Date
}

export type PersonaLifecycleState = "draft" | "active" | "superseded" | "deleted"

export type PersonaStatus =
  | { state: "not_confirmed"; current: null }
  | { state: "confirmed"; current: PersonaVersionRecord; lifecycle: PersonaLifecycleState }

export type PersonaChange = {
  type: "agent_persona.drafted"
  userId: string
  personaVersionId: string
  version: number
  createdBy: PersonaCreator
}

export type PersonaChangeSink = (change: PersonaChange) => void | Promise<void>

export type PersonaCatalog = {
  avatars: readonly { key: PersonaAvatarKey; label: string; image: string }[]
  accentColors: readonly ({ key: AccentColorKey } & (typeof ACCENT_PALETTE)[AccentColorKey])[]
  personalityPresets: readonly PersonalityPresetKey[]
  conversationLanguages: readonly ConversationLanguage[]
  introductionStatements: readonly IntroductionStatement[]
  nameMaxLength: number
  defaults: typeof DEFAULT_PERSONA
}
