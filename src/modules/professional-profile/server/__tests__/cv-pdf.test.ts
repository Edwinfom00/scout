import { describe, expect, it } from "vitest"
import { CV_IMPORT_LIMITS } from "@/modules/professional-profile/constants/profile"
import { hasPdfSignature, readCvPdf } from "@/modules/professional-profile/server/cv-pdf"
import { buildPdf, TWO_COLUMN_CV } from "@/modules/professional-profile/server/__tests__/pdf-fixture"

describe("readCvPdf", () => {
  it("reads a two-column CV in column order and collects link targets", async () => {
    const result = await readCvPdf(buildPdf([TWO_COLUMN_CV]))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const { text, pageCount, linkTargets } = result.value
    expect(pageCount).toBe(1)
    expect(text.indexOf("EXPERIENCE")).toBeLessThan(text.indexOf("EDUCATION"))
    expect(text.indexOf("EDUCATION")).toBeLessThan(text.indexOf("SKILLS"))
    expect(text.indexOf("SKILLS")).toBeLessThan(text.indexOf("LANGUAGES"))
    expect(text).toContain("Managed 12 carriers and cut late deliveries by 30%.")
    expect(text).not.toMatch(/30%\.\s*SAP/)
    expect(linkTargets).toContain("https://www.linkedin.com/in/janedoe/")
  })

  it("reports a PDF without enough text as having no text layer", async () => {
    const result = await readCvPdf(buildPdf([{ lines: [{ x: 50, y: 700, size: 12, text: "Scan" }] }]))
    expect(result).toEqual({ ok: false, error: "no_text_layer" })
  })

  it("refuses a PDF with more pages than the limit", async () => {
    const page = TWO_COLUMN_CV
    const result = await readCvPdf(buildPdf(Array.from({ length: CV_IMPORT_LIMITS.maxPages + 1 }, () => page)))
    expect(result).toEqual({ ok: false, error: "too_many_pages" })
  })

  it("reports bytes that are not a readable PDF", async () => {
    expect(await readCvPdf(new TextEncoder().encode("hello world"))).toEqual({ ok: false, error: "unreadable_pdf" })
    expect(await readCvPdf(new TextEncoder().encode("%PDF-1.4 broken"))).toEqual({ ok: false, error: "unreadable_pdf" })
  })

  it("detects the PDF signature only near the start of the file", () => {
    expect(hasPdfSignature(new TextEncoder().encode("%PDF-1.7"))).toBe(true)
    expect(hasPdfSignature(new TextEncoder().encode(`${" ".repeat(10)}%PDF-1.7`))).toBe(true)
    expect(hasPdfSignature(new TextEncoder().encode(`${" ".repeat(2000)}%PDF-1.7`))).toBe(false)
    expect(hasPdfSignature(new TextEncoder().encode("PK\u0003\u0004"))).toBe(false)
  })
})
