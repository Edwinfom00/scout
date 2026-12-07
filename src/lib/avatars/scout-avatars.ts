import type { PlushOptions, PlushTraits } from "./plush-style"

export const SCOUT_AVATAR_KEYS = [
  "scout",
  "pathfinder",
  "lookout",
  "navigator",
  "trailblazer",
  "sprout",
  "scholar",
  "dreamer",
] as const

export type ScoutAvatarKey = (typeof SCOUT_AVATAR_KEYS)[number]

export const DEFAULT_SCOUT_AVATAR_KEY: ScoutAvatarKey = "scout"

export interface ScoutAvatar {
  key: ScoutAvatarKey
  label: string
  traits: PlushTraits
}

const BASE_TRAITS: Omit<PlushTraits, "shape" | "bodyColor" | "accentColor"> = {
  eyes: "dots",
  mouth: null,
  eyewear: null,
  headwear: null,
  neckwear: null,
  blush: false,
  freckles: false,
}

function preset(key: ScoutAvatarKey, label: string, traits: Partial<PlushTraits> & Pick<PlushTraits, "shape" | "bodyColor" | "accentColor">): ScoutAvatar {
  return { key, label, traits: { ...BASE_TRAITS, ...traits } }
}

export const SCOUT_AVATARS: Record<ScoutAvatarKey, ScoutAvatar> = {
  scout: preset("scout", "Scout", {
    shape: "pin",
    bodyColor: "#ff7a1a",
    accentColor: "#21c7a8",
    eyes: "sparkle",
    mouth: "smile",
    headwear: "explorer",
    neckwear: "scarf",
    blush: true,
  }),
  pathfinder: preset("pathfinder", "Pathfinder", {
    shape: "cloud",
    bodyColor: "#2f6bff",
    accentColor: "#ffc61a",
    eyes: "pinpoint",
    headwear: "beanie",
    blush: true,
  }),
  lookout: preset("lookout", "Lookout", {
    shape: "egg",
    bodyColor: "#21c7a8",
    accentColor: "#ff7a1a",
    eyes: "eager",
    headwear: "cap",
    neckwear: "binoculars",
  }),
  navigator: preset("navigator", "Navigator", {
    shape: "bot",
    bodyColor: "#8a5cff",
    accentColor: "#21c7a8",
    eyewear: "visor",
    headwear: "antenna",
  }),
  trailblazer: preset("trailblazer", "Trailblazer", {
    shape: "star",
    bodyColor: "#ffc61a",
    accentColor: "#ff4d4d",
    eyes: "happy",
    mouth: "open",
    neckwear: "scarf",
  }),
  sprout: preset("sprout", "Sprout", {
    shape: "blob",
    bodyColor: "#8fd400",
    accentColor: "#ff4d6d",
    eyes: "googly",
    headwear: "sprout",
    blush: true,
    freckles: true,
  }),
  scholar: preset("scholar", "Scholar", {
    shape: "pebble",
    bodyColor: "#ff2fa8",
    accentColor: "#2f6bff",
    eyes: "sleepy",
    eyewear: "monocle",
    neckwear: "bowtie",
  }),
  dreamer: preset("dreamer", "Dreamer", {
    shape: "flower",
    bodyColor: "#ff8fb1",
    accentColor: "#8a5cff",
    eyes: "wink",
    mouth: "tiny",
    headwear: "beret",
    freckles: true,
  }),
}

function exactly<T>(value: T | null): { values: T[]; probability: number } {
  return value === null ? { values: [], probability: 0 } : { values: [value], probability: 100 }
}

export function traitsToOptions(traits: PlushTraits): Partial<PlushOptions> {
  const mouth = exactly(traits.mouth)
  const eyewear = exactly(traits.eyewear)
  const headwear = exactly(traits.headwear)
  const neckwear = exactly(traits.neckwear)
  return {
    shape: [traits.shape],
    eyes: [traits.eyes],
    bodyColor: [traits.bodyColor],
    accentColor: [traits.accentColor],
    mouth: mouth.values,
    mouthProbability: mouth.probability,
    eyewear: eyewear.values,
    eyewearProbability: eyewear.probability,
    headwear: headwear.values,
    headwearProbability: headwear.probability,
    neckwear: neckwear.values,
    neckwearProbability: neckwear.probability,
    blushProbability: traits.blush ? 100 : 0,
    frecklesProbability: traits.freckles ? 100 : 0,
  }
}

export function isScoutAvatarKey(value: unknown): value is ScoutAvatarKey {
  return typeof value === "string" && (SCOUT_AVATAR_KEYS as readonly string[]).includes(value)
}
