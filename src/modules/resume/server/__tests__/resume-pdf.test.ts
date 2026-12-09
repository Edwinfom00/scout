import { describe, expect, it } from "vitest"
import type { ResumeContent } from "@/modules/resume/@types"
import { encodeWinAnsi, isWinAnsiEncodable, measureText } from "@/modules/resume/server/pdf-fonts"
import { composeResumeContent } from "@/modules/resume/server/resume-content"
import { wrapText } from "@/modules/resume/server/pdf-layout"
import {
  fieldOfStudyLabel,
  formatMonth,
  formatNumericMonth,
  linkLabel,
  renderResumePdf,
} from "@/modules/resume/server/resume-pdf"
import { verifyResumeContent } from "@/modules/resume/server/resume-verification"
import { PROFILE, PROFILE_FACTS } from "@/modules/resume/server/__tests__/fixtures"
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
  const items: { page: number; text: string; x: number; y: number; width: number }[] = []
  const links: string[] = []
  for (let index = 1; index <= document.numPages; index += 1) {
    const page = await document.getPage(index)
    const text = await page.getTextContent()
    pages.push(text.items.map((item) => ("str" in item ? item.str : "")).join(" "))
    for (const item of text.items) {
      if ("str" in item) items.push({ page: index, text: item.str, x: item.transform[4], y: item.transform[5], width: item.width })
    }
    for (const annotation of await page.getAnnotations()) links.push((annotation as { url?: string }).url ?? "")
  }
  const info = (await document.getMetadata()).info as { Title?: string; Author?: string; Subject?: string }
  await task.destroy()
  return { pages, items, links, title: info.Title, author: info.Author, subject: info.Subject }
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

describe("resume design", () => {
  it("formats numeric months and readable link labels", () => {
    expect(formatNumericMonth("2025-11")).toBe("11/2025")
    expect(formatNumericMonth(null)).toBeNull()
    expect(linkLabel("https://www.edwinfom.dev/")).toBe("www.edwinfom.dev")
    expect(linkLabel("mailto:ada@example.com")).toBe("ada@example.com")
  })

  it("keeps the classic reading order: header, profile, experience, projects, education", async () => {
    const { pages } = await extractText(renderResumePdf(content("en"), CREATED_AT).bytes)
    const text = pages.join(" ")
    const order = ["Ada Lovelace", "Backend engineer", "PROFESSIONAL PROFILE", "WORK EXPERIENCE", "PROJECTS", "EDUCATION", "CERTIFICATIONS", "SKILLS", "LANGUAGES"]
    const positions = order.map((label) => text.indexOf(label))
    expect(positions.every((position) => position >= 0)).toBe(true)
    expect([...positions].sort((first, second) => first - second)).toEqual(positions)
  })

  it("places dates on the classic right tab and keeps titles clear of them", async () => {
    const { items } = await extractText(renderResumePdf(content("en"), CREATED_AT).bytes)
    const date = items.find((item) => item.text === "03/2019 – 06/2022")
    const title = items.find((item) => item.text === "Backend Engineer")
    expect(date).toBeDefined()
    expect(date!.x + date!.width).toBeCloseTo(595.28 - 45 - 54.08, 0)
    expect(title!.y).toBeCloseTo(date!.y, 2)
    expect(title!.x + title!.width).toBeLessThan(date!.x)
  })

  it("writes clickable links, the document language, and the holder as author", async () => {
    const rendered = renderResumePdf(content("fr"), CREATED_AT)
    const { links, author, subject, items } = await extractText(rendered.bytes)
    expect(links).toEqual(expect.arrayContaining(["https://github.com/ada", "https://example.com/ledger"]))
    expect(items.some((item) => item.text.includes("github.com/ada"))).toBe(true)
    expect(author).toBe("Ada Lovelace")
    expect(subject).toBe("Backend engineer")
    expect(Buffer.from(rendered.bytes).toString("latin1")).toContain("/Lang (fr)")
  })

  it("renders every template in English and French as selectable text", async () => {
    for (const key of ["classic", "modern", "compact"] as const) {
      for (const language of ["en", "fr"] as const) {
        const { pages } = await extractText(renderResumePdf(content(language, key), CREATED_AT).bytes)
        expect(pages.join(" ")).toContain("Migrated the order pipeline to Kafka.")
      }
    }
  })

  it("rejects content pinned to a retired template version", () => {
    const retired: ResumeContent = { ...content("en"), template: { key: "classic", version: 1 } }
    expect(verifyResumeContent(retired, PROFILE_FACTS)).toMatchObject({ template: "unknown_fact" })
  })
})
