const WHITESPACE = /\s+/g

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏﻿]/g

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  eacute: "é",
  egrave: "è",
  agrave: "à",
  ccedil: "ç",
  euro: "€",
  pound: "£",
  middot: "·",
  bull: "•",
}

export function collapseWhitespace(value: string): string {
  return value.replace(CONTROL_CHARACTERS, " ").replace(WHITESPACE, " ").trim()
}

export function foldKey(value: string): string {
  return collapseWhitespace(value)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}+#]+/gu, " ")
    .trim()
}

export function tokenize(value: string): string[] {
  return foldKey(value).split(" ").filter(Boolean)
}

export function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value
  return value.slice(0, maxLength).trimEnd()
}

function decodeCodePoint(code: number, fallback: string) {
  return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : fallback
}

export function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const hex = entity[1] === "x" || entity[1] === "X"
      return decodeCodePoint(Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10), match)
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match
  })
}

const BLOCK_TAGS = /<\/?(p|div|br|li|ul|ol|h[1-6]|tr|section|article|header|footer|blockquote|table)\b[^>]*>/gi

export function htmlToText(html: string): string {
  const decoded = decodeHtmlEntities(decodeHtmlEntities(html))
  const withoutScripts = decoded.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
  const withBreaks = withoutScripts
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(BLOCK_TAGS, "\n")
    .replace(/<[^>]+>/g, " ")
  return withBreaks
    .split("\n")
    .map((line) => collapseWhitespace(line))
    .filter(Boolean)
    .join("\n")
}

export function jaccard(left: readonly string[], right: readonly string[]): number {
  if (left.length === 0 || right.length === 0) return 0
  const a = new Set(left)
  const b = new Set(right)
  let shared = 0
  for (const value of a) if (b.has(value)) shared += 1
  return shared / (a.size + b.size - shared)
}

export function containsTerm(foldedText: string, term: string): boolean {
  const folded = foldKey(term)
  return folded !== "" && ` ${foldedText} `.includes(` ${folded} `)
}

export function uniqueValues<T>(values: Iterable<T>): T[] {
  return [...new Set(values)]
}
