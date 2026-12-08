export const PERSONA_FIELDS = [
  "displayName",
  "avatarKey",
  "accentColorKey",
  "personalityPresetKey",
  "conversationLanguage",
] as const

export const PERSONA_ISSUES = [
  "name_required",
  "name_too_long",
  "name_invalid_characters",
  "name_mixed_scripts",
  "name_reserved",
  "unknown_avatar",
  "unknown_accent_color",
  "unknown_personality",
  "unsupported_language",
] as const

export const PERSONA_ERRORS = ["invalid_input", "unauthenticated", "persona_store_unavailable"] as const
