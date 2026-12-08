import type { PersonaIssue } from "@/modules/agent-persona/@types"
import { PERSONA_NAME_MAX_GRAPHEMES, RESERVED_PERSONA_NAMES } from "@/modules/agent-persona/constants/catalog"

const NAME_PATTERN = /^[\p{L}\p{M}\p{N}]+(?:[ '\-’][\p{L}\p{M}\p{N}]+)*$/u

const CONFUSABLE_SCRIPTS = [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u] as const

const SKELETON_FOLDS: Readonly<Record<string, string>> = {
  а: "a", в: "b", е: "e", з: "3", і: "i", ј: "j", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x", ѕ: "s",
  α: "a", β: "b", ε: "e", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", τ: "t", υ: "u", χ: "x",
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", l: "i",
}

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" })

export function normalizePersonaName(raw: string) {
  return raw.normalize("NFC").trim().replace(/\s+/gu, " ")
}

export function countGraphemes(value: string) {
  return [...graphemes.segment(value)].length
}

export function nameSkeleton(value: string) {
  return [...value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()]
    .map((character) => SKELETON_FOLDS[character] ?? character)
    .join("")
}

const RESERVED_SKELETONS = new Set(RESERVED_PERSONA_NAMES.map(nameSkeleton))

function mixesConfusableScripts(name: string) {
  return CONFUSABLE_SCRIPTS.filter((script) => script.test(name)).length > 1
}

function isReserved(name: string) {
  const words = name.split(/[ '\-’]/u).filter(Boolean)
  const candidates = [...words, words.join("")].map(nameSkeleton)
  return candidates.some((candidate) => RESERVED_SKELETONS.has(candidate))
}

export function personaNameIssue(name: string): PersonaIssue | null {
  if (name.length === 0) return "name_required"
  if (countGraphemes(name) > PERSONA_NAME_MAX_GRAPHEMES) return "name_too_long"
  if (!NAME_PATTERN.test(name)) return "name_invalid_characters"
  if (mixesConfusableScripts(name)) return "name_mixed_scripts"
  if (isReserved(name)) return "name_reserved"
  return null
}
