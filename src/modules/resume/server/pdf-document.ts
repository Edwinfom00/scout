import "server-only"
import { deflateSync } from "node:zlib"
import { encodeWinAnsi, type PdfFont } from "@/modules/resume/server/pdf-fonts"

export const A4 = { width: 595.28, height: 841.89 } as const

export type PdfColor = readonly [number, number, number]

const FONT_RESOURCES: Record<PdfFont, string> = { regular: "F1", bold: "F2" }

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

export type PdfPage = { operations: string[] }

export function createPdfDocument() {
  const pages: PdfPage[] = []

  function addPage(): PdfPage {
    const page: PdfPage = { operations: [] }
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

  function toBytes(info: { title: string; createdAt: Date }): Uint8Array {
    const objects: Buffer[] = []
    const pageObjectIds = pages.map((_, index) => 5 + index * 2)
    objects.push(Buffer.from("<< /Type /Catalog /Pages 2 0 R >>", "latin1"))
    objects.push(
      Buffer.from(
        `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`,
        "latin1",
      ),
    )
    objects.push(Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "latin1"))
    objects.push(
      Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>", "latin1"),
    )
    for (const [index, page] of pages.entries()) {
      const contentId = pageObjectIds[index] + 1
      objects.push(
        Buffer.from(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${number(A4.width)} ${number(A4.height)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
          "latin1",
        ),
      )
      const stream = deflateSync(Buffer.from(page.operations.join("\n"), "latin1"))
      objects.push(
        Buffer.concat([
          Buffer.from(`<< /Length ${stream.length} /Filter /FlateDecode >>\nstream\n`, "latin1"),
          stream,
          Buffer.from("\nendstream", "latin1"),
        ]),
      )
    }
    const infoId = objects.length + 1
    objects.push(
      Buffer.from(
        `<< /Title ${textString(info.title)} /Producer (Scout) /CreationDate (${pdfDate(info.createdAt)}) >>`,
        "latin1",
      ),
    )

    const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")]
    let offset = chunks[0].length
    const offsets: number[] = []
    objects.forEach((body, index) => {
      offsets.push(offset)
      const chunk = Buffer.concat([
        Buffer.from(`${index + 1} 0 obj\n`, "latin1"),
        body,
        Buffer.from("\nendobj\n", "latin1"),
      ])
      chunks.push(chunk)
      offset += chunk.length
    })
    const xref = [
      "xref",
      `0 ${objects.length + 1}`,
      "0000000000 65535 f ",
      ...offsets.map((value) => `${value.toString().padStart(10, "0")} 00000 n `),
      "trailer",
      `<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>`,
      "startxref",
      offset.toString(),
      "%%EOF",
      "",
    ].join("\n")
    chunks.push(Buffer.from(xref, "latin1"))
    return new Uint8Array(Buffer.concat(chunks))
  }

  return { addPage, drawText, drawLine, toBytes, pageCount: () => pages.length }
}

export type PdfDocument = ReturnType<typeof createPdfDocument>
