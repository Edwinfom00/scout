import "server-only"
import { CV_IMPORT_LIMITS } from "@/modules/professional-profile/constants/profile"
import { layoutPageText, tidyCvText, type PositionedText } from "@/modules/professional-profile/server/cv-layout"

export type CvDocument = {
  text: string
  pageCount: number
  linkTargets: readonly string[]
}

export type CvReadFailure = "unreadable_pdf" | "no_text_layer" | "too_many_pages"

export type CvReadResult = { ok: true; value: CvDocument } | { ok: false; error: CvReadFailure }

export type CvPdfReader = (bytes: Uint8Array) => Promise<CvReadResult>

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs")

type TextItemLike = { str?: unknown; transform?: unknown; width?: unknown; height?: unknown }

type AnnotationLike = { subtype?: unknown; url?: unknown }

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d]

let pdfjs: Promise<PdfJs> | undefined

function loadPdfJs(): Promise<PdfJs> {
  pdfjs ??= (async () => {
    const worker = await import("pdfjs-dist/legacy/build/pdf.worker.mjs")
    Object.assign(globalThis, { pdfjsWorker: worker })
    return import("pdfjs-dist/legacy/build/pdf.mjs")
  })()
  return pdfjs
}

export function hasPdfSignature(bytes: Uint8Array) {
  const head = bytes.subarray(0, 1024)
  for (let start = 0; start + PDF_SIGNATURE.length <= head.length; start += 1) {
    if (PDF_SIGNATURE.every((byte, offset) => head[start + offset] === byte)) return true
  }
  return false
}

function toPositioned(item: TextItemLike): PositionedText | null {
  if (typeof item.str !== "string" || !Array.isArray(item.transform)) return null
  const [, , , scaleY, x, y] = item.transform as number[]
  return {
    text: item.str,
    x: Number(x) || 0,
    y: Number(y) || 0,
    width: typeof item.width === "number" ? item.width : 0,
    height: typeof item.height === "number" && item.height > 0 ? item.height : Math.abs(Number(scaleY)) || 0,
  }
}

function linkTargetsOf(annotations: readonly AnnotationLike[]) {
  return annotations.flatMap((annotation) =>
    annotation.subtype === "Link" && typeof annotation.url === "string" ? [annotation.url] : [],
  )
}

export const readCvPdf: CvPdfReader = async (bytes) => {
  if (!hasPdfSignature(bytes)) return { ok: false, error: "unreadable_pdf" }
  const { getDocument, VerbosityLevel } = await loadPdfJs()
  const task = getDocument({
    data: new Uint8Array(bytes),
    enableXfa: false,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: false,
    verbosity: VerbosityLevel.ERRORS,
  })
  try {
    const document = await task.promise
    if (document.numPages > CV_IMPORT_LIMITS.maxPages) return { ok: false, error: "too_many_pages" }
    const pages: string[] = []
    const linkTargets: string[] = []
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number)
      const [content, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()])
      const items = (content.items as TextItemLike[]).flatMap((item) => toPositioned(item) ?? [])
      pages.push(layoutPageText(items, page.view[2] - page.view[0]))
      linkTargets.push(...linkTargetsOf(annotations as AnnotationLike[]))
      page.cleanup()
    }
    const text = tidyCvText(pages, CV_IMPORT_LIMITS.maxTextChars)
    if (text.replace(/\s/gu, "").length < CV_IMPORT_LIMITS.minTextChars) return { ok: false, error: "no_text_layer" }
    return { ok: true, value: { text, pageCount: document.numPages, linkTargets } }
  } catch {
    return { ok: false, error: "unreadable_pdf" }
  } finally {
    await task.destroy().catch(() => undefined)
  }
}
