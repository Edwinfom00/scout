import "server-only"
import { createPdfDocument, type PdfColor, type PdfDocumentInfo } from "@/modules/resume/server/pdf-document"
import { measureText, PDF_FONT_ASCENT, PDF_FONT_DESCENT, type PdfFont } from "@/modules/resume/server/pdf-fonts"

export type TextStyle = {
  font: PdfFont
  size: number
  color: PdfColor
  link: string | null
}

export type TextRun = { text: string; style: TextStyle }

export type LayoutText = { kind: "text"; x: number; text: string; style: TextStyle }

export type LayoutRule = { kind: "rule"; x1: number; x2: number; offset: number; width: number; color: PdfColor }

export type LayoutItem = LayoutText | LayoutRule

export type LayoutLine = {
  size: number
  gapBefore: number
  keepWithNext: boolean
  items: readonly LayoutItem[]
}

export type LayoutFrame = {
  width: number
  height: number
  marginTop: number
  marginBottom: number
  marginLeft: number
  marginRight: number
  lineHeight: number
  firstLineAscent: number
}

export type PlacedLine = { page: number; baseline: number; line: LayoutLine }

export type RenderedLayout = { bytes: Uint8Array; pageCount: number }

type Word = { space: TextStyle | null; segments: TextRun[] }

type Token = { kind: "word"; word: Word } | { kind: "break" }

export function measureRun(run: TextRun) {
  return measureText(run.text, run.style.font, run.style.size)
}

export function measureRuns(runs: readonly TextRun[]) {
  return runs.reduce((total, run) => total + measureRun(run), 0)
}

function sameStyle(first: TextStyle, second: TextStyle) {
  return (
    first.font === second.font &&
    first.size === second.size &&
    first.link === second.link &&
    first.color.every((channel, index) => channel === second.color[index])
  )
}

function tokenize(runs: readonly TextRun[]): Token[] {
  const tokens: Token[] = []
  let current: Word | null = null
  let pendingSpace: TextStyle | null = null
  for (const run of runs) {
    for (const piece of run.text.split(/(\s+)/u)) {
      if (piece === "") continue
      if (/^\s+$/u.test(piece)) {
        const breaks = piece.match(/\r?\n/gu)?.length ?? 0
        for (let index = 0; index < breaks; index += 1) tokens.push({ kind: "break" })
        pendingSpace = breaks > 0 ? null : run.style
        current = null
        continue
      }
      if (current === null) {
        current = { space: pendingSpace, segments: [{ text: piece, style: run.style }] }
        tokens.push({ kind: "word", word: current })
        pendingSpace = null
        continue
      }
      current.segments.push({ text: piece, style: run.style })
    }
  }
  return tokens
}

function splitWord(word: Word, width: number): Word[] {
  const characters = word.segments.flatMap((segment) => [...segment.text].map((text) => ({ text, style: segment.style })))
  const pieces: Word[] = []
  let piece: TextRun[] = []
  let pieceWidth = 0
  for (const character of characters) {
    const characterWidth = measureRun(character)
    if (piece.length > 0 && pieceWidth + characterWidth > width) {
      pieces.push({ space: pieces.length === 0 ? word.space : null, segments: piece })
      piece = []
      pieceWidth = 0
    }
    piece.push(character)
    pieceWidth += characterWidth
  }
  if (piece.length > 0) pieces.push({ space: pieces.length === 0 ? word.space : null, segments: piece })
  return pieces
}

function appendRun(line: TextRun[], run: TextRun) {
  const last = line.at(-1)
  if (last !== undefined && sameStyle(last.style, run.style)) line[line.length - 1] = { text: last.text + run.text, style: last.style }
  else line.push(run)
}

export function wrapRuns(runs: readonly TextRun[], width: number): TextRun[][] {
  const lines: TextRun[][] = []
  let line: TextRun[] = []
  let lineWidth = 0

  function spaceStyle(word: Word) {
    if (word.space === null) return null
    return line.at(-1)?.style ?? word.space
  }

  function place(word: Word, withSpace: boolean) {
    const space = withSpace ? spaceStyle(word) : null
    if (space !== null) {
      appendRun(line, { text: " ", style: space })
      lineWidth += measureText(" ", space.font, space.size)
    }
    for (const segment of word.segments) appendRun(line, segment)
    lineWidth += measureRuns(word.segments)
  }

  function flush() {
    lines.push(line)
    line = []
    lineWidth = 0
  }

  for (const token of tokenize(runs)) {
    if (token.kind === "break") {
      if (line.length > 0) flush()
      continue
    }
    const pieces = measureRuns(token.word.segments) > width ? splitWord(token.word, width) : [token.word]
    for (const word of pieces) {
      const space = spaceStyle(word)
      const spaceWidth = space === null ? 0 : measureText(" ", space.font, space.size)
      const wordWidth = measureRuns(word.segments)
      if (line.length === 0) {
        place(word, false)
        continue
      }
      if (lineWidth + spaceWidth + wordWidth <= width) {
        place(word, true)
        continue
      }
      flush()
      place(word, false)
    }
  }
  if (line.length > 0) flush()
  return lines
}

export function wrapText(text: string, font: PdfFont, size: number, width: number): string[] {
  const style: TextStyle = { font, size, color: [0, 0, 0], link: null }
  return wrapRuns([{ text, style }], width).map((line) => line.map((run) => run.text).join(""))
}

export function placeRuns(runs: readonly TextRun[], x: number): LayoutText[] {
  let cursor = x
  return runs.map((run) => {
    const item: LayoutText = { kind: "text", x: cursor, text: run.text, style: run.style }
    cursor += measureRun(run)
    return item
  })
}

export type FlowOptions = {
  x: number
  width: number
  gapBefore: number
  lineGap?: number
  keep: "together" | "paragraph"
}

export function flowLines(runs: readonly TextRun[], options: FlowOptions): LayoutLine[] {
  const wrapped = wrapRuns(runs, options.width)
  const size = Math.max(...runs.map((run) => run.style.size))
  return wrapped.map((line, index) => ({
    size,
    gapBefore: index === 0 ? options.gapBefore : (options.lineGap ?? 0),
    keepWithNext:
      index < wrapped.length - 1 &&
      (options.keep === "together" || index === 0 || index === wrapped.length - 2 || wrapped.length <= 3),
    items: placeRuns(line, options.x),
  }))
}

function advance(line: LayoutLine, frame: LayoutFrame) {
  return line.gapBefore + line.size * frame.lineHeight
}

function topBaseline(line: LayoutLine, frame: LayoutFrame) {
  return frame.height - frame.marginTop - line.size * frame.firstLineAscent
}

function lowestBaseline(line: LayoutLine, frame: LayoutFrame) {
  const depth = Math.max(
    line.size * PDF_FONT_DESCENT,
    ...line.items.map((item) => (item.kind === "rule" ? item.offset + item.width / 2 : 0)),
  )
  return frame.marginBottom + depth
}

function chainsOf(lines: readonly LayoutLine[]): LayoutLine[][] {
  const chains: LayoutLine[][] = []
  let chain: LayoutLine[] = []
  for (const line of lines) {
    chain.push(line)
    if (!line.keepWithNext) {
      chains.push(chain)
      chain = []
    }
  }
  if (chain.length > 0) chains.push(chain)
  return chains
}

export function paginate(lines: readonly LayoutLine[], frame: LayoutFrame): PlacedLine[] {
  const placed: PlacedLine[] = []
  let page = 0
  let previous: number | null = null

  function positions(chain: readonly LayoutLine[], start: number | null) {
    let baseline = start
    return chain.map((line) => {
      baseline = baseline === null ? topBaseline(line, frame) : baseline - advance(line, frame)
      return baseline
    })
  }

  function fits(chain: readonly LayoutLine[], baselines: readonly number[]) {
    return chain.every((line, index) => baselines[index] >= lowestBaseline(line, frame))
  }

  for (const chain of chainsOf(lines)) {
    let baselines = positions(chain, previous)
    if (!fits(chain, baselines)) {
      const fresh = positions(chain, null)
      if (previous !== null && fits(chain, fresh)) {
        page += 1
        baselines = fresh
      } else {
        previous = placeLineByLine(chain, previous)
        continue
      }
    }
    chain.forEach((line, index) => placed.push({ page, baseline: baselines[index], line }))
    previous = baselines.at(-1) ?? previous
  }
  return placed

  function placeLineByLine(chain: readonly LayoutLine[], start: number | null) {
    let cursor = start
    for (const line of chain) {
      let baseline = cursor === null ? topBaseline(line, frame) : cursor - advance(line, frame)
      if (cursor !== null && baseline < lowestBaseline(line, frame)) {
        page += 1
        baseline = topBaseline(line, frame)
      }
      placed.push({ page, baseline, line })
      cursor = baseline
    }
    return cursor
  }
}

export function renderLayout(lines: readonly LayoutLine[], frame: LayoutFrame, info: PdfDocumentInfo): RenderedLayout {
  const document = createPdfDocument()
  const placed = paginate(lines, frame)
  const pageCount = Math.max(1, ...placed.map((entry) => entry.page + 1))
  const pages = Array.from({ length: pageCount }, () => document.addPage())
  for (const { page, baseline, line } of placed) {
    const target = pages[page]
    for (const item of line.items) {
      if (item.kind === "rule") {
        document.drawLine(target, [item.x1, baseline - item.offset], [item.x2, baseline - item.offset], item.width, item.color)
        continue
      }
      const { font, size, color, link } = item.style
      document.drawText(target, item.x, baseline, item.text, font, size, color)
      if (link !== null) {
        const width = measureText(item.text, font, size)
        document.addLink(target, [item.x, baseline - size * PDF_FONT_DESCENT, item.x + width, baseline + size * PDF_FONT_ASCENT], link)
      }
    }
  }
  return { bytes: document.toBytes(info), pageCount }
}
