import { describe, expect, it } from "vitest"
import { linkTarget } from "@/modules/resume/server/pdf-document"
import { measureText } from "@/modules/resume/server/pdf-fonts"
import {
  flowLines,
  paginate,
  wrapRuns,
  type LayoutFrame,
  type LayoutLine,
  type TextStyle,
} from "@/modules/resume/server/pdf-layout"

const BOLD: TextStyle = { font: "bold", size: 10, color: [0, 0, 0], link: null }
const REGULAR: TextStyle = { font: "regular", size: 10, color: [0, 0, 0], link: null }
const LINK: TextStyle = { font: "regular", size: 10, color: [0, 0, 1], link: "https://example.com" }

const FRAME: LayoutFrame = {
  width: 200,
  height: 100,
  marginTop: 10,
  marginBottom: 10,
  marginLeft: 10,
  marginRight: 10,
  lineHeight: 1,
  firstLineAscent: 1,
}

function line(keepWithNext: boolean, gapBefore = 0): LayoutLine {
  return { size: 10, gapBefore, keepWithNext, items: [] }
}

describe("wrapRuns", () => {
  it("keeps each run's style, merges equal neighbours, and never exceeds the width", () => {
    const lines = wrapRuns(
      [
        { text: "Language:", style: BOLD },
        { text: " English and more words", style: REGULAR },
        { text: " example.com", style: LINK },
      ],
      120,
    )
    expect(lines.length).toBeGreaterThan(1)
    expect(lines[0][0]).toEqual({ text: "Language: ", style: BOLD })
    for (const runs of lines) {
      const width = runs.reduce((total, run) => total + measureText(run.text, run.style.font, run.style.size), 0)
      expect(width).toBeLessThanOrEqual(120)
      runs.slice(1).forEach((run, index) => expect(run.style).not.toEqual(runs[index].style))
    }
    expect(lines.flat().map((run) => run.text).join(" ").replace(/\s+/gu, " ")).toBe("Language: English and more words example.com")
    expect(lines.flat().find((run) => run.text === "example.com")?.style.link).toBe("https://example.com")
  })

  it("starts a new line at a hard line break", () => {
    expect(wrapRuns([{ text: "first\nsecond", style: REGULAR }], 500).map((runs) => runs[0].text)).toEqual(["first", "second"])
  })
})

describe("flowLines", () => {
  it("keeps the first two and last two lines of a paragraph together", () => {
    const lines = flowLines([{ text: "word ".repeat(60), style: REGULAR }], { x: 0, width: 60, gapBefore: 4, keep: "paragraph" })
    expect(lines.length).toBeGreaterThan(4)
    expect(lines[0]).toMatchObject({ gapBefore: 4, keepWithNext: true })
    expect(lines[1].keepWithNext).toBe(false)
    expect(lines.at(-2)?.keepWithNext).toBe(true)
    expect(lines.at(-1)?.keepWithNext).toBe(false)
  })
})

describe("paginate", () => {
  it("moves a block that does not fit to the next page instead of splitting it", () => {
    const lines = [line(false), line(false), line(false), line(false), line(false), line(true), line(true), line(false)]
    const placed = paginate(lines, FRAME)
    expect(placed.slice(0, 5).every((entry) => entry.page === 0)).toBe(true)
    expect(placed.slice(5).every((entry) => entry.page === 1)).toBe(true)
    expect(placed[5].baseline).toBe(80)
  })

  it("breaks a block taller than a page line by line and keeps the reading order", () => {
    const placed = paginate(Array.from({ length: 20 }, () => line(true)), FRAME)
    expect(placed).toHaveLength(20)
    expect(Math.max(...placed.map((entry) => entry.page))).toBeGreaterThan(0)
    placed.forEach((entry) => expect(entry.baseline).toBeGreaterThanOrEqual(10))
  })

  it("ignores the gap before the first line of a page", () => {
    const placed = paginate([line(false, 50)], FRAME)
    expect(placed[0].baseline).toBe(80)
  })
})

describe("linkTarget", () => {
  it("allows only web and mail links", () => {
    expect(linkTarget("https://example.com/a b")).toBe("https://example.com/a%20b")
    expect(linkTarget("mailto:ada@example.com")).toBe("mailto:ada@example.com")
    expect(linkTarget("javascript:alert(1)")).toBeNull()
    expect(linkTarget("file:///etc/passwd")).toBeNull()
    expect(linkTarget("not a url")).toBeNull()
  })
})
