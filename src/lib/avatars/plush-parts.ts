import type { PlushShape } from "./plush-shapes"

export const PLUSH_EYES = ["dots", "pinpoint", "googly", "sleepy", "happy", "wink", "sparkle", "eager"] as const
export const PLUSH_MOUTHS = ["smile", "open", "tiny"] as const
export const PLUSH_EYEWEAR = ["glasses", "sunglasses", "visor", "monocle"] as const
export const PLUSH_HEADWEAR = ["beret", "headphones", "antenna", "sprout", "explorer", "cap", "beanie"] as const
export const PLUSH_NECKWEAR = ["bowtie", "scarf", "binoculars"] as const

export type PlushEyes = (typeof PLUSH_EYES)[number]
export type PlushMouth = (typeof PLUSH_MOUTHS)[number]
export type PlushEyewear = (typeof PLUSH_EYEWEAR)[number]
export type PlushHeadwear = (typeof PLUSH_HEADWEAR)[number]
export type PlushNeckwear = (typeof PLUSH_NECKWEAR)[number]

const INK = "url(#plushInk)"
const ACCENT = "url(#plushAccent)"
const ACCENT_DEEP = "url(#plushAccentDeep)"
const STROKE_INK = "#141414"
const CLAY = `filter="url(#plushClay)"`
const PLUSH = `filter="url(#plushPlush)"`

interface EyePair {
  left: number
  right: number
  y: number
  gap: number
}

function eyePair(shape: PlushShape): EyePair {
  return { left: 50 - shape.eyeGap, right: 50 + shape.eyeGap, y: shape.eyeY, gap: shape.eyeGap }
}

function dotEye(x: number, y: number): string {
  return (
    `<ellipse cx="${x}" cy="${y}" rx="3.1" ry="4.3" fill="${INK}"/>` +
    `<ellipse cx="${x - 0.9}" cy="${y - 1.7}" rx="0.9" ry="1.2" fill="#fff" opacity="0.8"/>`
  )
}

function pinpointEye(x: number, y: number): string {
  return (
    `<ellipse cx="${x}" cy="${y}" rx="2.1" ry="2.8" fill="${INK}"/>` +
    `<circle cx="${x - 0.6}" cy="${y - 1}" r="0.6" fill="#fff" opacity="0.75"/>`
  )
}

function sparkleEye(x: number, y: number): string {
  return (
    `<ellipse cx="${x}" cy="${y}" rx="3.7" ry="4.9" fill="${INK}"/>` +
    `<circle cx="${x - 1.1}" cy="${y - 1.9}" r="1.5" fill="#fff" opacity="0.95"/>` +
    `<circle cx="${x + 1.2}" cy="${y + 1.8}" r="0.7" fill="#fff" opacity="0.8"/>`
  )
}

function googlyEye(x: number, y: number, gap: number): string {
  const radius = Math.min(7.2, gap * 0.75)
  const pupil = radius * 0.56
  return (
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="url(#plushFelt)" stroke="#d6d4ca" stroke-width="0.6" ${CLAY}/>` +
    `<circle cx="${x + 0.6}" cy="${y + 0.4}" r="${pupil}" fill="${INK}"/>` +
    `<circle cx="${x - pupil * 0.25}" cy="${y - pupil * 0.35}" r="${pupil * 0.28}" fill="#fff" opacity="0.85"/>`
  )
}

function arcEye(x: number, y: number, lift: number): string {
  return `<path d="M${x - 4.5} ${y - lift / 2}Q${x} ${y + lift} ${x + 4.5} ${y - lift / 2}" fill="none" stroke="${STROKE_INK}" stroke-width="2.2" stroke-linecap="round"/>`
}

function brow(x: number, y: number, direction: 1 | -1): string {
  return `<path d="M${x - 3.6 * direction} ${y - 8.2}L${x + 3 * direction} ${y - 6.4}" stroke="${STROKE_INK}" stroke-width="1.9" stroke-linecap="round"/>`
}

export function renderEyes(shape: PlushShape, eyes: PlushEyes): string {
  const { left, right, y, gap } = eyePair(shape)
  switch (eyes) {
    case "dots":
      return dotEye(left, y) + dotEye(right, y)
    case "pinpoint":
      return pinpointEye(left, y) + pinpointEye(right, y)
    case "googly":
      return googlyEye(left, y, gap) + googlyEye(right, y, gap)
    case "sleepy":
      return arcEye(left, y, 3.6) + arcEye(right, y, 3.6)
    case "happy":
      return arcEye(left, y, -3.6) + arcEye(right, y, -3.6)
    case "wink":
      return dotEye(left, y) + arcEye(right, y, -3.6)
    case "sparkle":
      return sparkleEye(left, y) + sparkleEye(right, y)
    case "eager":
      return dotEye(left, y) + dotEye(right, y) + brow(left, y, 1) + brow(right, y, -1)
  }
}

export function renderMouth(shape: PlushShape, mouth: PlushMouth): string {
  const y = shape.eyeY + 11
  switch (mouth) {
    case "smile":
      return `<path d="M46 ${y}Q50 ${y + 3.6} 54 ${y}" fill="none" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>`
    case "open":
      return (
        `<path d="M45.5 ${y - 0.6}Q50 ${y - 1.4} 54.5 ${y - 0.6}Q54 ${y + 5} 50 ${y + 5}Q46 ${y + 5} 45.5 ${y - 0.6}Z" fill="${INK}"/>` +
        `<ellipse cx="50" cy="${y + 3.4}" rx="2.4" ry="1.3" fill="#ff6f8e"/>`
      )
    case "tiny":
      return `<ellipse cx="50" cy="${y}" rx="1.5" ry="1.8" fill="${INK}"/>`
  }
}

export function renderBlush(shape: PlushShape): string {
  const offset = shape.eyeGap + 7
  const y = shape.eyeY + 6
  return (
    `<ellipse cx="${50 - offset}" cy="${y}" rx="4.5" ry="2.6" fill="#ff7aa8" opacity="0.45" filter="url(#plushSoft)"/>` +
    `<ellipse cx="${50 + offset}" cy="${y}" rx="4.5" ry="2.6" fill="#ff7aa8" opacity="0.45" filter="url(#plushSoft)"/>`
  )
}

export function renderFreckles(shape: PlushShape): string {
  const offset = shape.eyeGap + 5
  const y = shape.eyeY + 7
  const cluster = (x: number) =>
    [
      [x - 1.8, y],
      [x + 1.8, y - 0.4],
      [x, y + 2],
    ]
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="0.75" fill="#000" opacity="0.28"/>`)
      .join("")
  return cluster(50 - offset) + cluster(50 + offset)
}

function lensRadius(gap: number): number {
  return Math.min(8.5, Math.max(6, gap * 0.62))
}

function frame(left: number, right: number, y: number, radius: number): string {
  const bridge = `<path d="M${left + radius} ${y - 0.5}Q50 ${y - 3} ${right - radius} ${y - 0.5}" fill="none" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>`
  const temples =
    `<path d="M${left - radius} ${y - 0.5}L${left - radius - 4} ${y - 1.5}" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M${right + radius} ${y - 0.5}L${right + radius + 4} ${y - 1.5}" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>`
  return bridge + temples
}

function glossStreak(x: number, y: number, radius: number): string {
  return `<path d="M${x - radius * 0.55} ${y - radius * 0.3}Q${x - radius * 0.2} ${y - radius * 0.62} ${x + radius * 0.2} ${y - radius * 0.55}" fill="none" stroke="#fff" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round"/>`
}

export function renderEyewear(shape: PlushShape, eyewear: PlushEyewear): string {
  const { left, right, y, gap } = eyePair(shape)
  const radius = lensRadius(gap)
  switch (eyewear) {
    case "glasses": {
      const lens = (x: number) =>
        `<circle cx="${x}" cy="${y}" r="${radius}" fill="#ffffff" fill-opacity="0.08" stroke="${STROKE_INK}" stroke-width="1.8"/>`
      return `<g ${CLAY}>${lens(left)}${lens(right)}${frame(left, right, y, radius)}</g>`
    }
    case "sunglasses": {
      const lens = (x: number) =>
        `<ellipse cx="${x}" cy="${y}" rx="${radius}" ry="${radius * 0.8}" fill="${INK}"/>` + glossStreak(x, y, radius)
      return `<g ${CLAY}>${lens(left)}${lens(right)}${frame(left, right, y, radius)}</g>`
    }
    case "visor": {
      const width = gap * 2 + 17
      const slit = (x: number) => `<rect x="${x - 3.4}" y="${y - 1.3}" width="6.8" height="2.6" rx="1.3" fill="${ACCENT}"/>`
      return (
        `<g ${CLAY}>` +
        `<rect x="${50 - width / 2}" y="${y - 5.5}" width="${width}" height="11" rx="5.5" fill="${INK}"/>` +
        `${slit(left)}${slit(right)}` +
        `<path d="M${50 - width / 2 + 4} ${y - 3.2}L${50 + width / 2 - 10} ${y - 3.2}" stroke="#fff" stroke-opacity="0.3" stroke-width="1" stroke-linecap="round"/>` +
        `</g>`
      )
    }
    case "monocle":
      return (
        `<g ${CLAY}>` +
        `<circle cx="${right}" cy="${y}" r="${radius}" fill="#ffffff" fill-opacity="0.1" stroke="url(#plushGold)" stroke-width="2"/>` +
        `<path d="M${right + radius * 0.7} ${y + radius * 0.7}Q${right + radius + 2} ${y + radius + 8} ${right + 2} ${y + radius + 14}" fill="none" stroke="#c9a23a" stroke-width="0.9" stroke-dasharray="1.4 1"/>` +
        `</g>`
      )
  }
}

export function renderHeadwear(shape: PlushShape, headwear: PlushHeadwear): string {
  const top = shape.topY
  const base = top + 5
  switch (headwear) {
    case "beret":
      return (
        `<g transform="rotate(-9 50 ${top})" ${PLUSH}>` +
        `<ellipse cx="52" cy="${top + 1}" rx="24" ry="10" fill="${INK}"/>` +
        `<circle cx="50" cy="${top - 9.5}" r="3" fill="${INK}"/>` +
        `</g>`
      )
    case "headphones": {
      const left = 50 - shape.earHalfWidth
      const right = 50 + shape.earHalfWidth
      const ear = shape.earY
      return (
        `<g ${CLAY}>` +
        `<path d="M${left} ${ear - 6}C${left} ${top - 18} ${right} ${top - 18} ${right} ${ear - 6}" fill="none" stroke="${STROKE_INK}" stroke-width="3.6" stroke-linecap="round"/>` +
        `<rect x="${left - 5}" y="${ear - 10}" width="10" height="18" rx="5" fill="${INK}"/>` +
        `<rect x="${right - 5}" y="${ear - 10}" width="10" height="18" rx="5" fill="${INK}"/>` +
        `</g>`
      )
    }
    case "antenna":
      return (
        `<path d="M50 ${top + 2}L50 ${top - 8}" stroke="${STROKE_INK}" stroke-width="2" stroke-linecap="round"/>` +
        `<circle cx="50" cy="${top - 10}" r="3.6" fill="${ACCENT}" ${CLAY}/>`
      )
    case "sprout":
      return (
        `<g ${CLAY}>` +
        `<path d="M50 ${top + 2}Q49 ${top - 4} 50 ${top - 8}" fill="none" stroke="#3f8f3a" stroke-width="1.8" stroke-linecap="round"/>` +
        `<path d="M50 ${top - 8}C44 ${top - 15} 37 ${top - 11} 39 ${top - 6}C43 ${top - 3} 47 ${top - 5} 50 ${top - 8}Z" fill="url(#plushLeaf)"/>` +
        `<path d="M50 ${top - 8}C56 ${top - 15} 63 ${top - 11} 61 ${top - 6}C57 ${top - 3} 53 ${top - 5} 50 ${top - 8}Z" fill="url(#plushLeaf)"/>` +
        `</g>`
      )
    case "explorer": {
      const base = top + 7
      return (
        `<g ${PLUSH}>` +
        `<ellipse cx="50" cy="${base - 1}" rx="27" ry="6.5" fill="url(#plushKhaki)"/>` +
        `<path d="M35 ${base - 2}C35 ${base - 19} 65 ${base - 19} 65 ${base - 2}Z" fill="url(#plushKhaki)"/>` +
        `<path d="M47 ${base - 15.5}Q50 ${base - 12} 53 ${base - 15.5}" fill="none" stroke="#000" stroke-opacity="0.22" stroke-width="1.2" stroke-linecap="round"/>` +
        `</g>` +
        `<path d="M35.4 ${base - 4.5}Q50 ${base - 1.5} 64.6 ${base - 4.5}L64.9 ${base - 1.6}Q50 ${base + 1.4} 35.1 ${base - 1.6}Z" fill="${ACCENT}" ${CLAY}/>`
      )
    }
    case "cap":
      return (
        `<g ${PLUSH}>` +
        `<ellipse cx="63" cy="${base - 0.5}" rx="17" ry="4.6" fill="${ACCENT_DEEP}"/>` +
        `<path d="M31 ${base + 1}C31 ${base - 19} 69 ${base - 19} 69 ${base + 1}Z" fill="${ACCENT}"/>` +
        `</g>` +
        `<circle cx="50" cy="${base - 14.5}" r="2" fill="${ACCENT_DEEP}" ${CLAY}/>`
      )
    case "beanie":
      return (
        `<g ${PLUSH}>` +
        `<path d="M29 ${base + 1}C29 ${base - 22} 71 ${base - 22} 71 ${base + 1}Z" fill="${ACCENT}"/>` +
        `<rect x="27" y="${base - 4}" width="46" height="8.5" rx="4.2" fill="${ACCENT_DEEP}"/>` +
        `<circle cx="50" cy="${base - 19}" r="5" fill="url(#plushFelt)"/>` +
        `</g>`
      )
  }
}

function bowtie(y: number): string {
  return (
    `<g ${CLAY} fill="${INK}">` +
    `<path d="M50 ${y}C46 ${y - 2} 42 ${y - 7} 39 ${y - 5}C36 ${y - 3} 36 ${y + 3} 39 ${y + 5}C42 ${y + 7} 46 ${y + 2} 50 ${y}Z"/>` +
    `<path d="M50 ${y}C54 ${y - 2} 58 ${y - 7} 61 ${y - 5}C64 ${y - 3} 64 ${y + 3} 61 ${y + 5}C58 ${y + 7} 54 ${y + 2} 50 ${y}Z"/>` +
    `<rect x="47.4" y="${y - 2.7}" width="5.2" height="5.4" rx="1.8"/>` +
    `</g>`
  )
}

function scarf(y: number, halfWidth: number): string {
  const left = 50 - halfWidth
  const right = 50 + halfWidth
  return (
    `<g ${PLUSH}>` +
    `<path d="M44 ${y + 2}L56 ${y + 2}L50 ${y + 14}Z" fill="${ACCENT_DEEP}" stroke="${ACCENT_DEEP}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M${left} ${y - 3.5}Q50 ${y + 3} ${right} ${y - 3.5}L${right} ${y + 2}Q50 ${y + 9} ${left} ${y + 2}Z" fill="${ACCENT}"/>` +
    `<circle cx="50" cy="${y + 3.4}" r="3.4" fill="${ACCENT_DEEP}"/>` +
    `</g>`
  )
}

function binoculars(y: number): string {
  const barrel = (x: number) =>
    `<rect x="${x}" y="${y}" width="7.4" height="10" rx="3" fill="${INK}"/>` +
    `<ellipse cx="${x + 3.7}" cy="${y + 9.2}" rx="2.6" ry="1.1" fill="${ACCENT}"/>`
  return (
    `<path d="M43 ${y + 1}Q50 ${y - 6} 57 ${y + 1}" fill="none" stroke="#6b4a2b" stroke-width="1.3" stroke-linecap="round"/>` +
    `<g ${CLAY}>${barrel(41.6)}${barrel(51)}<rect x="47.5" y="${y + 2.4}" width="5" height="3.6" rx="1.2" fill="${INK}"/></g>`
  )
}

export function renderNeckwear(shape: PlushShape, neckwear: PlushNeckwear): string {
  switch (neckwear) {
    case "bowtie":
      return bowtie(shape.neckY + 4)
    case "scarf":
      return scarf(shape.neckY, shape.neckHalfWidth)
    case "binoculars":
      return binoculars(shape.neckY)
  }
}
