export const PLUSH_SHAPES = [
  "cloud",
  "frog",
  "cone",
  "heart",
  "pebble",
  "egg",
  "ghost",
  "bot",
  "pin",
  "star",
  "blob",
  "flower",
] as const

export type PlushShapeName = (typeof PLUSH_SHAPES)[number]

export interface PlushShape {
  body: string
  eyeY: number
  eyeGap: number
  topY: number
  earY: number
  earHalfWidth: number
  neckY: number
  neckHalfWidth: number
  baseY: number
}

function circles(list: Array<[number, number, number]>): string {
  return list.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join("")
}

function polar(cx: number, cy: number, radius: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180
  return [Number((cx + radius * Math.cos(radians)).toFixed(2)), Number((cy + radius * Math.sin(radians)).toFixed(2))]
}

function roundedStar(cx: number, cy: number, outer: number, inner: number, rounding: number): string {
  const points = Array.from({ length: 10 }, (_, index) =>
    polar(cx, cy, index % 2 === 0 ? outer : inner, -90 + index * 36),
  )
  const outline = points.map(([x, y]) => `${x},${y}`).join(" ")
  return `<polygon points="${outline}" stroke="url(#plushBody)" stroke-width="${rounding}" stroke-linejoin="round"/>`
}

function petals(cx: number, cy: number, distance: number, radius: number, count: number): Array<[number, number, number]> {
  return Array.from({ length: count }, (_, index) => [...polar(cx, cy, distance, -90 + (index * 360) / count), radius])
}

export const PLUSH_SHAPE_GEOMETRY: Record<PlushShapeName, PlushShape> = {
  cloud: {
    body:
      `<ellipse cx="50" cy="54" rx="28" ry="27"/>` +
      circles([
        [30, 36, 13],
        [50, 30, 14],
        [70, 36, 13],
        [80, 54, 13],
        [72, 72, 13],
        [50, 78, 13],
        [28, 72, 13],
        [20, 54, 13],
      ]),
    eyeY: 52,
    eyeGap: 9,
    topY: 18,
    earY: 52,
    earHalfWidth: 40,
    neckY: 72,
    neckHalfWidth: 20,
    baseY: 91,
  },
  frog: {
    body: `<ellipse cx="50" cy="62" rx="36" ry="26"/>` + circles([[31, 40, 13], [69, 40, 13]]),
    eyeY: 40,
    eyeGap: 19,
    topY: 33,
    earY: 60,
    earHalfWidth: 37,
    neckY: 78,
    neckHalfWidth: 24,
    baseY: 88,
  },
  cone: {
    body: `<path d="M44 19Q50 9 56 19C68 38 80 58 86 74Q91 88 76 88L24 88Q9 88 14 74C20 58 32 38 44 19Z"/>`,
    eyeY: 58,
    eyeGap: 13,
    topY: 16,
    earY: 60,
    earHalfWidth: 30,
    neckY: 74,
    neckHalfWidth: 24,
    baseY: 88,
  },
  heart: {
    body: `<path d="M50 84C30 70 12 58 12 40C12 26 23 18 34 18C42 18 47 22 50 28C53 22 58 18 66 18C77 18 88 26 88 40C88 58 70 70 50 84Z"/>`,
    eyeY: 44,
    eyeGap: 12,
    topY: 24,
    earY: 42,
    earHalfWidth: 38,
    neckY: 64,
    neckHalfWidth: 18,
    baseY: 84,
  },
  pebble: {
    body: `<rect x="16" y="20" width="68" height="68" rx="30"/>`,
    eyeY: 50,
    eyeGap: 13,
    topY: 21,
    earY: 54,
    earHalfWidth: 34,
    neckY: 74,
    neckHalfWidth: 26,
    baseY: 88,
  },
  egg: {
    body: `<path d="M50 14C72 14 86 36 86 58C86 78 70 89 50 89C30 89 14 78 14 58C14 36 28 14 50 14Z"/>`,
    eyeY: 54,
    eyeGap: 12,
    topY: 15,
    earY: 56,
    earHalfWidth: 36,
    neckY: 74,
    neckHalfWidth: 26,
    baseY: 89,
  },
  ghost: {
    body: `<path d="M18 50C18 28 32 16 50 16C68 16 82 28 82 50L82 80Q82 88 75 85Q69 80 63 86Q57 92 50 86Q43 80 37 86Q31 92 25 85Q18 82 18 78Z"/>`,
    eyeY: 46,
    eyeGap: 12,
    topY: 17,
    earY: 48,
    earHalfWidth: 32,
    neckY: 66,
    neckHalfWidth: 26,
    baseY: 89,
  },
  bot: {
    body: `<rect x="18" y="26" width="64" height="60" rx="18"/>` + circles([[17, 56, 7], [83, 56, 7]]),
    eyeY: 52,
    eyeGap: 13,
    topY: 27,
    earY: 56,
    earHalfWidth: 38,
    neckY: 72,
    neckHalfWidth: 26,
    baseY: 86,
  },
  pin: {
    body: `<path d="M48 89.5C40 79 18 66 18 44C18 26 32 12 50 12C68 12 82 26 82 44C82 66 60 79 52 89.5Q50 92.5 48 89.5Z"/>`,
    eyeY: 42,
    eyeGap: 12,
    topY: 13,
    earY: 44,
    earHalfWidth: 33,
    neckY: 62,
    neckHalfWidth: 22,
    baseY: 92,
  },
  star: {
    body: roundedStar(50, 55, 36, 19, 10),
    eyeY: 50,
    eyeGap: 9,
    topY: 16,
    earY: 52,
    earHalfWidth: 30,
    neckY: 69,
    neckHalfWidth: 14,
    baseY: 89,
  },
  blob: {
    body: `<path d="M30 22C48 12 72 20 80 38C88 56 84 80 62 86C44 91 22 84 17 64C13 48 20 28 30 22Z"/>`,
    eyeY: 48,
    eyeGap: 12,
    topY: 18,
    earY: 52,
    earHalfWidth: 34,
    neckY: 70,
    neckHalfWidth: 24,
    baseY: 88,
  },
  flower: {
    body: circles([[50, 54, 22], ...petals(50, 54, 22, 14, 6)]),
    eyeY: 53,
    eyeGap: 9,
    topY: 19,
    earY: 54,
    earHalfWidth: 38,
    neckY: 70,
    neckHalfWidth: 16,
    baseY: 90,
  },
}
