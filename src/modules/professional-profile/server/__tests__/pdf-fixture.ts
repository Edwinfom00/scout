export type FixtureLine = { x: number; y: number; size: number; text: string }

export type FixturePage = { lines: readonly FixtureLine[]; links?: readonly { url: string }[] }

function escapePdfText(text: string) {
  return text.replace(/[()\\]/g, (character) => `\\${character}`)
}

export function buildPdf(pages: readonly FixturePage[]): Uint8Array {
  const objects: string[] = []
  const add = (body: string) => {
    objects.push(body)
    return objects.length
  }

  const catalogId = add("")
  const pagesId = add("")
  const fontId = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
  const pageIds = pages.map((page) => {
    const content = page.lines
      .map(({ x, y, size, text }) => `BT /F1 ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`)
      .join("\n")
    const contentId = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
    const annotationIds = (page.links ?? []).map((link, index) =>
      add(
        `<< /Type /Annot /Subtype /Link /Rect [40 ${20 + index * 20} 200 ${34 + index * 20}] /A << /S /URI /URI (${escapePdfText(link.url)}) >> >>`,
      ),
    )
    const annotations = annotationIds.length > 0 ? ` /Annots [${annotationIds.map((id) => `${id} 0 R`).join(" ")}]` : ""
    return add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R${annotations} >>`,
    )
  })
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`

  let output = "%PDF-1.4\n"
  const offsets: number[] = []
  objects.forEach((body, index) => {
    offsets.push(output.length)
    output += `${index + 1} 0 obj\n${body}\nendobj\n`
  })
  const xref = output.length
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  output += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")
  output += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new Uint8Array(Buffer.from(output, "latin1"))
}

export const TWO_COLUMN_CV: FixturePage = {
  lines: [
    { x: 50, y: 760, size: 18, text: "Jane Doe" },
    { x: 50, y: 740, size: 11, text: "Senior Logistics Coordinator" },
    { x: 50, y: 726, size: 9, text: "jane.doe@example.com · +33 6 12 34 56 78" },
    { x: 50, y: 700, size: 12, text: "EXPERIENCE" },
    { x: 50, y: 682, size: 10, text: "Logistics Coordinator - Acme Freight, Lyon" },
    { x: 50, y: 668, size: 10, text: "March 2021 - June 2024" },
    { x: 50, y: 654, size: 10, text: "Managed 12 carriers and cut late deliveries by 30%." },
    { x: 380, y: 700, size: 12, text: "SKILLS" },
    { x: 380, y: 682, size: 10, text: "SAP, Excel, Negotiation" },
    { x: 380, y: 650, size: 12, text: "LANGUAGES" },
    { x: 380, y: 632, size: 10, text: "French (native), English C1" },
    { x: 50, y: 620, size: 12, text: "EDUCATION" },
    { x: 50, y: 602, size: 10, text: "MSc Supply Chain, University of Lyon, 2018 - 2020" },
  ],
  links: [{ url: "https://www.linkedin.com/in/janedoe/" }, { url: "mailto:jane.doe@example.com" }],
}
