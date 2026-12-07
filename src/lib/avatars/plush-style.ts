import type { Prng, Style, StyleSchema } from "@dicebear/core"

import { darken, lighten, toHexColor } from "./color"
import {
  PLUSH_EYES,
  PLUSH_EYEWEAR,
  PLUSH_HEADWEAR,
  PLUSH_MOUTHS,
  PLUSH_NECKWEAR,
  renderBlush,
  renderEyes,
  renderEyewear,
  renderFreckles,
  renderHeadwear,
  renderMouth,
  renderNeckwear,
  type PlushEyes,
  type PlushEyewear,
  type PlushHeadwear,
  type PlushMouth,
  type PlushNeckwear,
} from "./plush-parts"
import { PLUSH_SHAPE_GEOMETRY, PLUSH_SHAPES, type PlushShapeName } from "./plush-shapes"

export const PLUSH_BODY_COLORS = ["2f6bff", "8fd400", "ffc61a", "ff2fa8", "ff7a1a", "8a5cff", "21c7a8", "ff4d4d"]
export const PLUSH_ACCENT_COLORS = ["ff4d6d", "ffc61a", "21c7a8", "2f6bff"]

export interface PlushOptions {
  shape: PlushShapeName[]
  eyes: PlushEyes[]
  mouth: PlushMouth[]
  mouthProbability: number
  eyewear: PlushEyewear[]
  eyewearProbability: number
  headwear: PlushHeadwear[]
  headwearProbability: number
  neckwear: PlushNeckwear[]
  neckwearProbability: number
  blushProbability: number
  frecklesProbability: number
  bodyColor: string[]
  accentColor: string[]
  texture: boolean
}

export interface PlushTraits {
  shape: PlushShapeName
  eyes: PlushEyes
  mouth: PlushMouth | null
  eyewear: PlushEyewear | null
  headwear: PlushHeadwear | null
  neckwear: PlushNeckwear | null
  blush: boolean
  freckles: boolean
  bodyColor: string
  accentColor: string
}

function enumArray(values: readonly string[]): StyleSchema {
  return { type: "array", items: { type: "string", enum: [...values] }, default: [...values] }
}

function probability(defaultValue: number): StyleSchema {
  return { type: "integer", minimum: 0, maximum: 100, default: defaultValue }
}

function colorArray(values: string[]): StyleSchema {
  return { type: "array", items: { type: "string", pattern: "^#?[0-9a-fA-F]{6}$" }, default: [...values] }
}

export const plushSchema: StyleSchema = {
  type: "object",
  properties: {
    shape: enumArray(PLUSH_SHAPES),
    eyes: enumArray(PLUSH_EYES),
    mouth: enumArray(PLUSH_MOUTHS),
    mouthProbability: probability(25),
    eyewear: enumArray(PLUSH_EYEWEAR),
    eyewearProbability: probability(35),
    headwear: enumArray(PLUSH_HEADWEAR),
    headwearProbability: probability(40),
    neckwear: enumArray(PLUSH_NECKWEAR),
    neckwearProbability: probability(30),
    blushProbability: probability(30),
    frecklesProbability: probability(15),
    bodyColor: colorArray(PLUSH_BODY_COLORS),
    accentColor: colorArray(PLUSH_ACCENT_COLORS),
    texture: { type: "boolean", default: true },
  },
}

function allowed<T extends string>(requested: unknown, catalog: readonly T[]): T[] {
  if (!Array.isArray(requested)) return [...catalog]
  const filtered = requested.filter((value): value is T => catalog.includes(value as T))
  return filtered.length > 0 ? filtered : [...catalog]
}

function colors(requested: unknown, fallback: string[]): string[] {
  const parsed = Array.isArray(requested)
    ? requested.flatMap((value) => (typeof value === "string" ? (toHexColor(value) ?? []) : []))
    : []
  return parsed.length > 0 ? parsed : fallback.map((value) => `#${value}`)
}

function chance(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback
}

function optional<T>(prng: Prng, likelihood: number, catalog: T[]): T | null {
  const enabled = prng.bool(likelihood)
  const picked = prng.pick(catalog)
  return enabled && picked !== undefined ? picked : null
}

const PRNG_WARMUP_ROUNDS = 12

function warmUp(prng: Prng): void {
  for (let round = 0; round < PRNG_WARMUP_ROUNDS; round += 1) prng.next()
}

export function pickPlushTraits(prng: Prng, options: Partial<PlushOptions>): PlushTraits {
  warmUp(prng)
  const shapes = allowed(options.shape, PLUSH_SHAPES)
  const eyes = allowed(options.eyes, PLUSH_EYES)
  const bodyColors = colors(options.bodyColor, PLUSH_BODY_COLORS)
  const accentColors = colors(options.accentColor, PLUSH_ACCENT_COLORS)
  return {
    shape: prng.pick(shapes, PLUSH_SHAPES[0]),
    eyes: prng.pick(eyes, PLUSH_EYES[0]),
    bodyColor: prng.pick(bodyColors, `#${PLUSH_BODY_COLORS[0]}`),
    accentColor: prng.pick(accentColors, `#${PLUSH_ACCENT_COLORS[0]}`),
    mouth: optional(prng, chance(options.mouthProbability, 25), allowed(options.mouth, PLUSH_MOUTHS)),
    eyewear: optional(prng, chance(options.eyewearProbability, 35), allowed(options.eyewear, PLUSH_EYEWEAR)),
    headwear: optional(prng, chance(options.headwearProbability, 40), allowed(options.headwear, PLUSH_HEADWEAR)),
    neckwear: optional(prng, chance(options.neckwearProbability, 30), allowed(options.neckwear, PLUSH_NECKWEAR)),
    blush: prng.bool(chance(options.blushProbability, 30)),
    freckles: prng.bool(chance(options.frecklesProbability, 15)),
  }
}

function radial(id: string, stops: Array<[number, string]>, attributes: string): string {
  const stopMarkup = stops.map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`).join("")
  return `<radialGradient id="${id}" ${attributes}>${stopMarkup}</radialGradient>`
}

function rimShade(blur: number, dx: number, dy: number, opacity: number): string {
  return (
    `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="blur"/>` +
    `<feOffset in="blur" dx="${dx}" dy="${dy}" result="shifted"/>` +
    `<feComposite in="SourceAlpha" in2="shifted" operator="out" result="rim"/>` +
    `<feFlood flood-color="#000" flood-opacity="${opacity}"/>` +
    `<feComposite in2="rim" operator="in" result="rimShade"/>` +
    `<feMerge result="shaded"><feMergeNode in="SourceGraphic"/><feMergeNode in="rimShade"/></feMerge>`
  )
}

function grain(frequency: number, strength: number): string {
  return (
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="2" seed="7" result="noise"/>` +
    `<feColorMatrix in="noise" type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1" result="grayNoise"/>` +
    `<feComposite in="shaded" in2="grayNoise" operator="arithmetic" k1="${strength}" k2="${1 - strength / 2}" k3="0" k4="0" result="grained"/>` +
    `<feComposite in="grained" in2="SourceAlpha" operator="in" result="textured"/>`
  )
}

function definitions(traits: PlushTraits, texture: boolean): string {
  const body = traits.bodyColor
  const gradients =
    radial(
      "plushBody",
      [
        [0, lighten(body, 0.42)],
        [0.42, body],
        [1, darken(body, 0.32)],
      ],
      `gradientUnits="userSpaceOnUse" cx="40" cy="36" r="62" fx="34" fy="28"`,
    ) +
    radial(
      "plushInk",
      [
        [0, "#5a5a5a"],
        [0.45, "#1c1c1c"],
        [1, "#050505"],
      ],
      `cx="0.35" cy="0.3" r="0.8"`,
    ) +
    radial(
      "plushFelt",
      [
        [0, "#ffffff"],
        [1, "#e9e7df"],
      ],
      `cx="0.35" cy="0.3" r="0.8"`,
    ) +
    radial(
      "plushAccent",
      [
        [0, lighten(traits.accentColor, 0.45)],
        [1, darken(traits.accentColor, 0.25)],
      ],
      `cx="0.35" cy="0.3" r="0.8"`,
    ) +
    radial(
      "plushAccentDeep",
      [
        [0, darken(traits.accentColor, 0.05)],
        [1, darken(traits.accentColor, 0.42)],
      ],
      `cx="0.35" cy="0.3" r="0.8"`,
    ) +
    radial(
      "plushKhaki",
      [
        [0, "#e8cf9a"],
        [0.5, "#c9a46a"],
        [1, "#8a6a3c"],
      ],
      `cx="0.35" cy="0.3" r="0.85"`,
    ) +
    radial(
      "plushGold",
      [
        [0, "#ffe9a3"],
        [1, "#b8892a"],
      ],
      `cx="0.35" cy="0.3" r="0.9"`,
    ) +
    radial(
      "plushLeaf",
      [
        [0, "#a6e36a"],
        [1, "#3f8f3a"],
      ],
      `cx="0.35" cy="0.3" r="0.9"`,
    )
  const soft = `<filter id="plushSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter>`
  if (!texture) {
    const flat = `<filter id="plushPlush"><feOffset dx="0" dy="0"/></filter><filter id="plushClay"><feOffset dx="0" dy="0"/></filter>`
    return `<defs>${gradients}${soft}${flat}</defs>`
  }
  const plush =
    `<filter id="plushPlush" x="-10%" y="-10%" width="120%" height="120%">` +
    rimShade(4, -2, -4, 0.3) +
    grain(0.95, 0.38) +
    `<feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="3" result="fuzz"/>` +
    `<feDisplacementMap in="textured" in2="fuzz" scale="1.4" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>`
  const clay =
    `<filter id="plushClay" x="-20%" y="-20%" width="140%" height="140%">` +
    rimShade(1, -0.5, -0.9, 0.35) +
    grain(1.6, 0.18) +
    `</filter>`
  return `<defs>${gradients}${soft}${plush}${clay}</defs>`
}

export function renderPlush(traits: PlushTraits, texture: boolean): string {
  const shape = PLUSH_SHAPE_GEOMETRY[traits.shape]
  const parts = [
    definitions(traits, texture),
    `<ellipse cx="50" cy="${Math.min(96, shape.baseY + 3)}" rx="30" ry="3.5" fill="#000" opacity="0.2" filter="url(#plushSoft)"/>`,
    `<g fill="url(#plushBody)" filter="url(#plushPlush)">${shape.body}</g>`,
    traits.blush ? renderBlush(shape) : "",
    traits.freckles ? renderFreckles(shape) : "",
    renderEyes(shape, traits.eyes),
    traits.mouth ? renderMouth(shape, traits.mouth) : "",
    traits.eyewear ? renderEyewear(shape, traits.eyewear) : "",
    traits.neckwear ? renderNeckwear(shape, traits.neckwear) : "",
    traits.headwear ? renderHeadwear(shape, traits.headwear) : "",
  ]
  return parts.filter((part): part is string => Boolean(part)).join("")
}

export const plush: Style<PlushOptions> = {
  meta: {
    title: "Scout Plush",
    creator: "Scout",
    license: { name: "MIT", url: "https://opensource.org/licenses/MIT" },
  },
  schema: plushSchema,
  create: ({ prng, options }) => {
    const traits = pickPlushTraits(prng, options)
    return {
      attributes: { viewBox: "0 0 100 100", fill: "none", "shape-rendering": "auto" },
      body: renderPlush(traits, options.texture !== false),
      extra: () => ({ ...traits }),
    }
  },
}
