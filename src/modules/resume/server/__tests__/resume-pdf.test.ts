import { describe, expect, it } from "vitest"
import type { ResumeContent } from "@/modules/resume/@types"
import { encodeWinAnsi, isWinAnsiEncodable, measureText } from "@/modules/resume/server/pdf-fonts"
import { composeResumeContent } from "@/modules/resume/server/resume-content"
import { fieldOfStudyLabel, formatMonth, renderResumePdf, wrapText } from "@/modules/resume/server/resume-pdf"
import { PROFILE } from "@/modules/resume/server/__tests__/fixtures"
import { RESUME_LABELS } from "@/modules/resume/constants/templates"

const CREATED_AT = new Date("2026-12-09T10:00:00.000Z")

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs")

let pdfjs: Promise<PdfJs> | undefined

function loadPdfJs() {
  pdfjs ??= (async () => {
    const worker = await import("pdfjs-dist/legacy/build/pdf.worker.mjs")
    Object.assign(globalThis, { pdfjsWorker: worker })
    return import("pdfjs-dist/legacy/build/pdf.mjs")
  })()
  return pdfjs
}

async function extractText(bytes: Uint8Array) {
  const { getDocument } = await loadPdfJs()
  const task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: false })
  const document = await task.promise
  const pages: string[] = []
  for (let index = 1; index <= document.numPages; index += 1) {
    const page = await document.getPage(index)
    const text = await page.getTextContent()
    pages.push(text.items.map((item) => ("str" in item ? item.str : "")).join(" "))
  }
  const title = ((await document.getMetadata()).info as { Title?: string }).Title
  await task.destroy()
  return { pages, title }
}

function content(language: "en" | "fr", templateKey: "classic" | "modern" | "compact" = "classic"): ResumeContent {
  return composeResumeContent({
    kind: "master",
    profile: PROFILE,
    request: { templateKey, language, assistance: "none" },
    holderName: "Ada Lovelace",
  })
}

describe("pdf fonts", () => {
  it("encodes French text in WinAnsi and transliterates what it cannot encode", () => {
    expect(isWinAnsiEncodable("Développeur – œuvre « là » €")).toBe(true)
    expect(encodeWinAnsi("é’•")).toEqual([0xe9, 0x92, 0x95])
    expect(encodeWinAnsi("ő")).toEqual([0x6f])
    expect(encodeWinAnsi("漢")).toEqual([0x3f])
  })

  it("measures text with the standard Helvetica metrics", () => {
    expect(measureText("A", "regular", 1000)).toBe(667)
    expect(measureText("A", "bold", 1000)).toBe(722)
  })
})

describe("resume layout helpers", () => {
  it("wraps text to the available width and splits words longer than a line", () => {
    const lines = wrapText("one two three four five six seven", "regular", 10, 60)
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) expect(measureText(line, "regular", 10)).toBeLessThanOrEqual(60)
    expect(wrapText("x".repeat(80), "regular", 10, 50).every((line) => measureText(line, "regular", 10) <= 50)).toBe(true)
  })

  it("formats months in the resume language", () => {
    expect(formatMonth("2021-03", RESUME_LABELS.en)).toBe("Mar 2021")
    expect(formatMonth("2021-08", RESUME_LABELS.fr)).toBe("août 2021")
    expect(formatMonth(null, RESUME_LABELS.en)).toBeNull()
  })

  it("shows catalog fields of study with their localized label and free text as written", () => {
    expect(fieldOfStudyLabel("computing", "fr")).toBe("Technologies de l'information et de la communication")
    expect(fieldOfStudyLabel("Marine biology", "en")).toBe("Marine biology")
  })
})

describe("renderResumePdf", () => {
  it("produces a readable PDF with the confirmed content and localized headings", async () => {
    const rendered = renderResumePdf(content("fr"), CREATED_AT)
    expect(Buffer.from(rendered.bytes.subarray(0, 8)).toString("latin1")).toBe("%PDF-1.4")
    expect(rendered.pageCount).toBe(1)

    const { pages, title } = await extractText(rendered.bytes)
    const text = pages.join(" ")
    expect(title).toBe("Ada Lovelace")
    expect(text).toContain("Ada Lovelace")
    expect(text).toContain("EXPÉRIENCE PROFESSIONNELLE")
    expect(text).toContain("Développeur web")
    expect(text).toContain("Gère les équipes et communique avec les clients.")
    expect(text).toContain("Migrated the order pipeline to Kafka.")
    expect(text).toContain("Aujourd’hui")
  })

  it("is deterministic for the same content and creation time", () => {
    const first = renderResumePdf(content("en"), CREATED_AT)
    const second = renderResumePdf(content("en"), CREATED_AT)
    expect(Buffer.from(first.bytes).equals(Buffer.from(second.bytes))).toBe(true)
    expect(Buffer.from(renderResumePdf(content("en", "modern"), CREATED_AT).bytes).equals(Buffer.from(first.bytes))).toBe(
      false,
    )
  })

  it("flows long content onto further pages", async () => {
    const base = content("en", "compact")
    const long: ResumeContent = {
      ...base,
      experiences: Array.from({ length: 12 }, () => base.experiences[0]),
    }
    const rendered = renderResumePdf(long, CREATED_AT)
    expect(rendered.pageCount).toBeGreaterThan(1)
    const { pages } = await extractText(rendered.bytes)
    expect(pages).toHaveLength(rendered.pageCount)
  })
})
