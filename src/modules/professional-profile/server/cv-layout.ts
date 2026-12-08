import "server-only"

export type PositionedText = {
  text: string
  x: number
  y: number
  width: number
  height: number
}

type Line = { y: number; height: number; items: PositionedText[] }

type Region = { kind: "full" | "left" | "right"; lines: Line[] }

const SLOT_WIDTH = 2
const MIN_GUTTER_RATIO = 0.025
const GUTTER_SEARCH_START = 0.2
const GUTTER_SEARCH_END = 0.8
const MIN_COLUMN_LINES = 3
const FULL_WIDTH_TOLERANCE = 0.1
const PARAGRAPH_GAP_RATIO = 1.7
const ATTRIBUTE_COLUMN_SHARED_BASELINES = 0.75
const ATTRIBUTE_COLUMN_DATE_LIKE = 0.5
const DATE_LIKE = /\b(?:19|20)\d{2}\b|\b(?:present|current|today|aujourd|présent|actuel|heute|derzeit)/iu

function lineHeight(item: PositionedText) {
  return item.height > 0 ? item.height : 10
}

function groupLines(items: readonly PositionedText[]): Line[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x)
  const lines: Line[] = []
  for (const item of sorted) {
    const line = lines.at(-1)
    if (line && Math.abs(line.y - item.y) <= Math.max(line.height, lineHeight(item)) * 0.5) {
      line.items.push(item)
      line.height = Math.max(line.height, lineHeight(item))
    } else {
      lines.push({ y: item.y, height: lineHeight(item), items: [item] })
    }
  }
  for (const line of lines) line.items.sort((a, b) => a.x - b.x)
  return lines
}

function joinItems(items: readonly PositionedText[]) {
  let text = ""
  let previousEnd: number | null = null
  for (const item of items) {
    const gap = previousEnd === null ? 0 : item.x - previousEnd
    const needsSpace =
      previousEnd !== null && gap > lineHeight(item) * 0.15 && !/\s$/u.test(text) && !/^\s/u.test(item.text)
    text += `${needsSpace ? " " : ""}${item.text}`
    previousEnd = item.x + item.width
  }
  return text.replace(/\s+/gu, " ").trim()
}

function crosses(item: PositionedText, gutter: number) {
  return item.x < gutter && item.x + item.width > gutter
}

function quietRuns(items: readonly PositionedText[], pageWidth: number, lineCount: number) {
  const slots = Math.ceil(pageWidth / SLOT_WIDTH)
  const coverage = new Uint16Array(slots + 1)
  for (const item of items) {
    const start = Math.max(0, Math.floor(item.x / SLOT_WIDTH))
    const end = Math.min(slots, Math.ceil((item.x + item.width) / SLOT_WIDTH))
    for (let slot = start; slot <= end; slot += 1) coverage[slot] += 1
  }
  const tolerated = Math.max(1, Math.floor(lineCount * FULL_WIDTH_TOLERANCE))
  const from = Math.floor((pageWidth * GUTTER_SEARCH_START) / SLOT_WIDTH)
  const to = Math.ceil((pageWidth * GUTTER_SEARCH_END) / SLOT_WIDTH)
  const minLength = Math.ceil((pageWidth * MIN_GUTTER_RATIO) / SLOT_WIDTH)
  const runs: { start: number; length: number }[] = []
  let runStart: number | null = null
  for (let slot = from; slot <= to + 1; slot += 1) {
    const quiet = slot <= to && coverage[slot] <= tolerated
    if (quiet) {
      runStart ??= slot
    } else if (runStart !== null) {
      if (slot - runStart >= minLength) runs.push({ start: runStart, length: slot - runStart })
      runStart = null
    }
  }
  return runs.sort((a, b) => b.length - a.length)
}

function isAttributeColumn(lines: readonly Line[], gutter: number) {
  const right = lines.flatMap((line) => {
    const items = line.items.filter((item) => item.x >= gutter)
    return items.length > 0 ? [{ text: joinItems(items), shared: line.items.some((item) => item.x + item.width <= gutter) }] : []
  })
  if (right.length === 0) return false
  const shared = right.filter((line) => line.shared).length / right.length
  const dateLike = right.filter((line) => DATE_LIKE.test(line.text)).length / right.length
  return shared >= ATTRIBUTE_COLUMN_SHARED_BASELINES && dateLike >= ATTRIBUTE_COLUMN_DATE_LIKE
}

function splitsIntoColumns(items: readonly PositionedText[], gutter: number) {
  const sides = items.filter((item) => !crosses(item, gutter))
  const left = groupLines(sides.filter((item) => item.x + item.width <= gutter)).length
  const right = groupLines(sides.filter((item) => item.x >= gutter)).length
  return left >= MIN_COLUMN_LINES && right >= MIN_COLUMN_LINES
}

export function findGutter(items: readonly PositionedText[], pageWidth: number): number | null {
  if (pageWidth <= 0 || items.length === 0) return null
  const lines = groupLines(items)
  for (const run of quietRuns(items, pageWidth, lines.length)) {
    const gutter = (run.start + run.length / 2) * SLOT_WIDTH
    if (!splitsIntoColumns(items, gutter)) continue
    return isAttributeColumn(lines, gutter) ? null : gutter
  }
  return null
}

function regionsOf(items: readonly PositionedText[], gutter: number): Region[] {
  const rightStart = Math.min(...items.filter((item) => item.x >= gutter).map((item) => item.x))
  const reachesRight = (item: PositionedText) => item.x < gutter && item.x + item.width > rightStart + 1
  const regions: Region[] = []
  for (const row of groupLines(items)) {
    if (row.items.some(reachesRight)) {
      const last = regions.at(-1)
      if (last?.kind === "full") last.lines.push(row)
      else regions.push({ kind: "full", lines: [row] })
      continue
    }
    if (regions.length === 0 || regions.at(-1)?.kind === "full") {
      regions.push({ kind: "left", lines: [] }, { kind: "right", lines: [] })
    }
    const left = row.items.filter((item) => item.x < gutter)
    const right = row.items.filter((item) => item.x >= gutter)
    if (left.length > 0) regions.at(-2)?.lines.push({ ...row, items: left })
    if (right.length > 0) regions.at(-1)?.lines.push({ ...row, items: right })
  }
  return regions
}

function renderLines(lines: readonly Line[]) {
  const output: string[] = []
  let previous: Line | null = null
  for (const line of lines) {
    const text = joinItems(line.items)
    if (text === "") continue
    if (previous !== null && previous.y - line.y > Math.max(previous.height, line.height) * PARAGRAPH_GAP_RATIO) {
      output.push("")
    }
    output.push(text)
    previous = line
  }
  return output.join("\n")
}

export function layoutPageText(items: readonly PositionedText[], pageWidth: number): string {
  const visible = items.filter((item) => item.text.trim() !== "")
  if (visible.length === 0) return ""
  const gutter = findGutter(visible, pageWidth)
  if (gutter === null) return renderLines(groupLines(visible))
  return regionsOf(visible, gutter)
    .map((region) => renderLines(region.lines))
    .filter((text) => text !== "")
    .join("\n\n")
}

export function tidyCvText(pages: readonly string[], maxChars: number) {
  const text = pages
    .join("\n\n")
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, "")
    .replace(/[^\S\n]+/gu, " ")
    .replace(/ *\n */gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim()
  return text.length > maxChars ? text.slice(0, maxChars) : text
}
