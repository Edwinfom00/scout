import { DEFAULT_SCOUT_AVATAR_KEY, SCOUT_AVATAR_KEYS } from "@/lib/avatars/scout-avatars"

export const PERSONA_AVATAR_KEYS = SCOUT_AVATAR_KEYS

export const ACCENT_COLOR_KEYS = ["cobalt", "sky", "indigo", "iris", "orchid", "graphite"] as const

export const ACCENT_PALETTE = {
  cobalt: { light: "#2f6bff", dark: "#5b8bff" },
  sky: { light: "#0b7fb5", dark: "#38bdf8" },
  indigo: { light: "#4f46e5", dark: "#818cf8" },
  iris: { light: "#7c4dff", dark: "#a78bfa" },
  orchid: { light: "#b5179e", dark: "#e879f9" },
  graphite: { light: "#52525b", dark: "#a1a1aa" },
} as const satisfies Record<(typeof ACCENT_COLOR_KEYS)[number], { light: string; dark: string }>

export const PERSONALITY_PRESET_KEYS = ["warm", "direct", "analytical"] as const

export const PERSONALITY_PRESETS = {
  warm: {
    presetKey: "warm",
    version: 1,
    formality: "medium",
    verbosity: "balanced",
    encouragement: "high",
    styleGuideReference: null,
    evaluationReference: null,
  },
  direct: {
    presetKey: "direct",
    version: 1,
    formality: "medium",
    verbosity: "brief",
    encouragement: "low",
    styleGuideReference: null,
    evaluationReference: null,
  },
  analytical: {
    presetKey: "analytical",
    version: 1,
    formality: "high",
    verbosity: "detailed",
    encouragement: "medium",
    styleGuideReference: null,
    evaluationReference: null,
  },
} as const

export const CONVERSATION_LANGUAGES = ["en", "fr"] as const

export const INTRODUCTION_STATEMENTS = ["ai_agent", "capabilities", "limits", "stop", "changeable"] as const

export const INTRODUCTION_TEMPLATES = {
  standard: { templateKey: "standard", version: 1, statements: INTRODUCTION_STATEMENTS },
} as const

export const CURRENT_INTRODUCTION_TEMPLATE = INTRODUCTION_TEMPLATES.standard

export const PERSONA_NAME_MAX_GRAPHEMES = 24

export const RESERVED_PERSONA_NAMES = [
  "admin",
  "administrator",
  "system",
  "operator",
  "support",
  "moderator",
  "staff",
  "official",
  "root",
  "superuser",
  "helpdesk",
  "scoutsupport",
  "scoutteam",
  "scoutadmin",
  "scoutsystem",
] as const

export const DEFAULT_PERSONA = {
  displayName: "Scout",
  avatarKey: DEFAULT_SCOUT_AVATAR_KEY,
  accentColorKey: "cobalt",
  personalityPresetKey: "warm",
  conversationLanguage: "en",
} as const

export const PERSONA_CREATORS = ["user", "system_default"] as const
