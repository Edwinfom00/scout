import type { PlushShape } from "./plush-shapes"

export const PLUSH_EYES = ["dots", "pinpoint", "googly", "sleepy", "happy", "wink"] as const
export const PLUSH_MOUTHS = ["smile", "open", "tiny"] as const
export const PLUSH_EYEWEAR = ["glasses", "sunglasses"] as const
export const PLUSH_HEADWEAR = ["beret", "headphones", "antenna", "sprout"] as const

export type PlushEyes = (typeof PLUSH_EYES)[number]
export type PlushMouth = (typeof PLUSH_MOUTHS)[number]
export type PlushEyewear = (typeof PLUSH_EYEWEAR)[number]
export type PlushHeadwear = (typeof PLUSH_HEADWEAR)[number]

const INK = "url(#plushInk)"
const STROKE_INK = "#141414"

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

function googlyEye(x: number, y: number, gap: number): string {
  const radius = Math.min(7.2, gap * 0.75)
  const pupil = radius * 0.56
  return (
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="url(#plushFelt)" stroke="#d6d4ca" stroke-width="0.6" filter="url(#plushClay)"/>` +
    `<circle cx="${x + 0.6}" cy="${y + 0.4}" r="${pupil}" fill="${INK}"/>` +
    `<circle cx="${x - pupil * 0.25}" cy="${y - pupil * 0.35}" r="${pupil * 0.28}" fill="#fff" opacity="0.85"/>`
  )
}

function arcEye(x: number, y: number, lift: number): string {
  return `<path d="M${x - 4.5} ${y - lift / 2}Q${x} ${y + lift} ${x + 4.5} ${y - lift / 2}" fill="none" stroke="${STROKE_INK}" stroke-width="2.2" stroke-linecap="round"/>`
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

function lensRadius(gap: number): number {
  return Math.min(8.5, Math.max(6, gap * 0.62))
}

export function renderEyewear(shape: PlushShape, eyewear: PlushEyewear): string {
  const { left, right, y, gap } = eyePair(shape)
  const radius = lensRadius(gap)
  const bridge = `<path d="M${left + radius} ${y - 0.5}Q50 ${y - 3} ${right - radius} ${y - 0.5}" fill="none" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>`
  const temples =
    `<path d="M${left - radius} ${y - 0.5}L${left - radius - 4} ${y - 1.5}" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M${right + radius} ${y - 0.5}L${right + radius + 4} ${y - 1.5}" stroke="${STROKE_INK}" stroke-width="1.8" stroke-linecap="round"/>`
  if (eyewear === "glasses") {
    const lens = (x: number) =>
      `<circle cx="${x}" cy="${y}" r="${radius}" fill="#ffffff" fill-opacity="0.08" stroke="${STROKE_INK}" stroke-width="1.8"/>`
    return `<g filter="url(#plushClay)">${lens(left)}${lens(right)}${bridge}${temples}</g>`
  }
  const lens = (x: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${radius}" ry="${radius * 0.8}" fill="${INK}"/>` +
    `<path d="M${x - radius * 0.55} ${y - radius * 0.3}Q${x - radius * 0.2} ${y - radius * 0.62} ${x + radius * 0.2} ${y - radius * 0.55}" fill="none" stroke="#fff" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round"/>`
  return `<g filter="url(#plushClay)">${lens(left)}${lens(right)}${bridge}${temples}</g>`
}

export function renderHeadwear(shape: PlushShape, headwear: PlushHeadwear): string {
  const top = shape.topY
  switch (headwear) {
    case "beret":
      return (
        `<g transform="rotate(-9 50 ${top})" filter="url(#plushPlush)">` +
        `<ellipse cx="52" cy="${top + 1}" rx="24" ry="10" fill="${INK}"/>` +
        `<circle cx="50" cy="${top - 9.5}" r="3" fill="${INK}"/>` +
        `</g>`
      )
    case "headphones": {
      const left = 50 - shape.earHalfWidth
      const right = 50 + shape.earHalfWidth
      const ear = shape.earY
      return (
        `<g filter="url(#plushClay)">` +
        `<path d="M${left} ${ear - 6}C${left} ${top - 18} ${right} ${top - 18} ${right} ${ear - 6}" fill="none" stroke="${STROKE_INK}" stroke-width="3.6" stroke-linecap="round"/>` +
        `<rect x="${left - 5}" y="${ear - 10}" width="10" height="18" rx="5" fill="${INK}"/>` +
        `<rect x="${right - 5}" y="${ear - 10}" width="10" height="18" rx="5" fill="${INK}"/>` +
        `</g>`
      )
    }
    case "antenna":
      return (
        `<path d="M50 ${top + 2}L50 ${top - 8}" stroke="${STROKE_INK}" stroke-width="2" stroke-linecap="round"/>` +
        `<circle cx="50" cy="${top - 10}" r="3.6" fill="url(#plushAccent)" filter="url(#plushClay)"/>`
      )
    case "sprout":
      return (
        `<g filter="url(#plushClay)">` +
        `<path d="M50 ${top + 2}Q49 ${top - 4} 50 ${top - 8}" fill="none" stroke="#3f8f3a" stroke-width="1.8" stroke-linecap="round"/>` +
        `<path d="M50 ${top - 8}C44 ${top - 15} 37 ${top - 11} 39 ${top - 6}C43 ${top - 3} 47 ${top - 5} 50 ${top - 8}Z" fill="url(#plushLeaf)"/>` +
        `<path d="M50 ${top - 8}C56 ${top - 15} 63 ${top - 11} 61 ${top - 6}C57 ${top - 3} 53 ${top - 5} 50 ${top - 8}Z" fill="url(#plushLeaf)"/>` +
        `</g>`
      )
  }
}

export function renderBowtie(shape: PlushShape): string {
  const y = shape.neckY
  return (
    `<g filter="url(#plushClay)" fill="${INK}">` +
    `<path d="M50 ${y}C46 ${y - 2} 42 ${y - 7} 39 ${y - 5}C36 ${y - 3} 36 ${y + 3} 39 ${y + 5}C42 ${y + 7} 46 ${y + 2} 50 ${y}Z"/>` +
    `<path d="M50 ${y}C54 ${y - 2} 58 ${y - 7} 61 ${y - 5}C64 ${y - 3} 64 ${y + 3} 61 ${y + 5}C58 ${y + 7} 54 ${y + 2} 50 ${y}Z"/>` +
    `<rect x="47.4" y="${y - 2.7}" width="5.2" height="5.4" rx="1.8"/>` +
    `</g>`
  )
}
