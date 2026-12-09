import "server-only"
import { deflateSync } from "node:zlib"
import { encodeWinAnsi, type PdfFont } from "@/modules/resume/server/pdf-fonts"

export const A4 = { width: 595.28, height: 841.89 } as const

export type PdfColor = readonly [number, number, number]

export type PdfRect = readonly [number, number, number, number]

export type PdfDocumentInfo = {
  title: string
  author: string | null
  subject: string | null
  language: string
  createdAt: Date
}

const FONTS: readonly { font: PdfFont; resource: string; baseFont: string }[] = [
  { font: "regular", resource: "F1", baseFont: "Helvetica" },
  { font: "bold", resource: "F2", baseFont: "Helvetica-Bold" },
  { font: "italic", resource: "F3", baseFont: "Helvetica-Oblique" },
]

const FONT_RESOURCES = Object.fromEntries(FONTS.map((entry) => [entry.font, entry.resource])) as Record<PdfFont, string>

const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"])

function number(value: number) {
  return Number(value.toFixed(2)).toString()
}

function literal(codes: readonly number[]) {
  return codes
    .map((code) => {
      if (code === 0x28 || code === 0x29 || code === 0x5c) return `\\${String.fromCharCode(code)}`
      if (code < 0x20 || code > 0x7e) return `\\${code.toString(8).padStart(3, "0")}`
      return String.fromCharCode(code)
    })
    .join("")
}

function asciiLiteral(value: string) {
  return literal([...value].map((character) => character.charCodeAt(0)))
}

function textString(value: string) {
  const units = [0xfe, 0xff]
  for (const character of value) {
    const encoded = Buffer.from(character, "utf16le")
    for (let index = 0; index < encoded.length; index += 2) units.push(encoded[index + 1], encoded[index])
  }
  return `<${Buffer.from(units).toString("hex").toUpperCase()}>`
}

function pdfDate(date: Date) {
  const iso = date.toISOString()
  return `D:${iso.slice(0, 4)}${iso.slice(5, 7)}${iso.slice(8, 10)}${iso.slice(11, 13)}${iso.slice(14, 16)}${iso.slice(17, 19)}Z`
}

export function linkTarget(url: string): string | null {
  try {
    const parsed = new URL(url.trim())
    if (!LINK_PROTOCOLS.has(parsed.protocol)) return null
    const href = parsed.href
    return /^[\x21-\x7e]+$/u.test(href) ? href : null
  } catch {
    return null
  }
}

type PdfLink = { rect: PdfRect; uri: string }

export type PdfPage = { operations: string[]; links: PdfLink[] }

function createObjectTable() {
  const bodies: (Buffer | null)[] = []
  return {
    reserve() {
      bodies.push(null)
      return bodies.length
    },
    set(id: number, body: string | Buffer) {
      bodies[id - 1] = typeof body === "string" ? Buffer.from(body, "latin1") : body
    },
    add(body: string | Buffer) {
      bodies.push(typeof body === "string" ? Buffer.from(body, "latin1") : body)
      return bodies.length
    },
    serialize(rootId: number, infoId: number) {
      const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")]
      let offset = chunks[0].length
      const offsets: number[] = []
      bodies.forEach((body, index) => {
        if (body === null) throw new Error(`PDF object ${index + 1} was reserved but never written`)
        offsets.push(offset)
        const chunk = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`, "latin1"), body, Buffer.from("\nendobj\n", "latin1")])
        chunks.push(chunk)
        offset += chunk.length
      })
      const xref = [
        "xref",
        `0 ${bodies.length + 1}`,
        "0000000000 65535 f ",
        ...offsets.map((value) => `${value.toString().padStart(10, "0")} 00000 n `),
        "trailer",
        `<< /Size ${bodies.length + 1} /Root ${rootId} 0 R /Info ${infoId} 0 R >>`,
        "startxref",
        offset.toString(),
        "%%EOF",
        "",
      ].join("\n")
      chunks.push(Buffer.from(xref, "latin1"))
      return new Uint8Array(Buffer.concat(chunks))
    },
  }
}

export function createPdfDocument() {
  const pages: PdfPage[] = []

  function addPage(): PdfPage {
    const page: PdfPage = { operations: [], links: [] }
    pages.push(page)
    return page
  }

  function drawText(page: PdfPage, x: number, y: number, text: string, font: PdfFont, size: number, color: PdfColor) {
    page.operations.push(
      `BT ${color.map(number).join(" ")} rg /${FONT_RESOURCES[font]} ${number(size)} Tf ${number(x)} ${number(y)} Td (${literal(encodeWinAnsi(text))}) Tj ET`,
    )
  }

  function drawLine(page: PdfPage, from: [number, number], to: [number, number], width: number, color: PdfColor) {
    page.operations.push(
      `${color.map(number).join(" ")} RG ${number(width)} w ${number(from[0])} ${number(from[1])} m ${number(to[0])} ${number(to[1])} l S`,
    )
  }

  function addLink(page: PdfPage, rect: PdfRect, url: string) {
    const uri = linkTarget(url)
    if (uri !== null) page.links.push({ rect, uri })
  }

  function toBytes(info: PdfDocumentInfo): Uint8Array {
    const table = createObjectTable()
    const catalogId = table.reserve()
    const pagesId = table.reserve()
    const fontIds = FONTS.map((entry) =>
      table.add(`<< /Type /Font /Subtype /Type1 /BaseFont /${entry.baseFont} /Encoding /WinAnsiEncoding >>`),
    )
    const fontResources = FONTS.map((entry, index) => `/${entry.resource} ${fontIds[index]} 0 R`).join(" ")

    const pageIds = pages.map((page) => {
      const pageId = table.reserve()
      const stream = deflateSync(Buffer.from(page.operations.join("\n"), "latin1"))
      const contentId = table.add(
        Buffer.concat([
          Buffer.from(`<< /Length ${stream.length} /Filter /FlateDecode >>\nstream\n`, "latin1"),
          stream,
          Buffer.from("\nendstream", "latin1"),
        ]),
      )
      const annotationIds = page.links.map((link) =>
        table.add(
          `<< /Type /Annot /Subtype /Link /Rect [${link.rect.map(number).join(" ")}] /Border [0 0 0] /F 4 /A << /S /URI /URI (${asciiLiteral(link.uri)}) >> >>`,
        ),
      )
      const annotations = annotationIds.length === 0 ? "" : ` /Annots [${annotationIds.map((id) => `${id} 0 R`).join(" ")}]`
      table.set(
        pageId,
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${number(A4.width)} ${number(A4.height)}] /Resources << /Font << ${fontResources} >> >> /Contents ${contentId} 0 R${annotations} >>`,
      )
      return pageId
    })

    table.set(pagesId, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`)
    table.set(
      catalogId,
      `<< /Type /Catalog /Pages ${pagesId} 0 R /Lang (${asciiLiteral(info.language)}) /ViewerPreferences << /DisplayDocTitle true >> >>`,
    )
    const author = info.author === null ? "" : ` /Author ${textString(info.author)}`
    const subject = info.subject === null ? "" : ` /Subject ${textString(info.subject)}`
    const infoId = table.add(
      `<< /Title ${textString(info.title)}${author}${subject} /Creator (Scout) /Producer (Scout) /CreationDate (${pdfDate(info.createdAt)}) >>`,
    )
    return table.serialize(catalogId, infoId)
  }

  return { addPage, drawText, drawLine, addLink, toBytes, pageCount: () => pages.length }
}

export type PdfDocument = ReturnType<typeof createPdfDocument>
