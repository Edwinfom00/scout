import "server-only"
import type { ResumeContent } from "@/modules/resume/@types"
import type { PdfColor } from "@/modules/resume/server/pdf-document"
import type { PdfFont } from "@/modules/resume/server/pdf-fonts"
import { paginate, type LayoutItem } from "@/modules/resume/server/pdf-layout"
import { composeResumeLayout } from "@/modules/resume/server/resume-pdf"

const FONT_FAMILY = "Helvetica, Arial, sans-serif"

const FONT_ATTRIBUTES: Record<PdfFont, string> = {
  regular: "",
  bold: ' font-weight="700"',
  italic: ' font-style="italic"',
}

const XML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }

function escapeXml(text: string) {
  return text.replace(/[&<>"']/g, (character) => XML_ESCAPES[character])
}

function round(value: number) {
  return Number(value.toFixed(2))
}

function colorOf(color: PdfColor) {
  const [red, green, blue] = color.map((channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255))
  return `rgb(${red},${green},${blue})`
}

function drawItem(item: LayoutItem, y: number) {
  if (item.kind === "rule") {
    const ruleY = round(y + item.offset)
    return `<line x1="${round(item.x1)}" y1="${ruleY}" x2="${round(item.x2)}" y2="${ruleY}" stroke="${colorOf(item.color)}" stroke-width="${round(item.width)}"/>`
  }
  const { font, size, color } = item.style
  return `<text x="${round(item.x)}" y="${round(y)}" font-size="${round(size)}" fill="${colorOf(color)}"${FONT_ATTRIBUTES[font]}>${escapeXml(item.text)}</text>`
}

export function renderResumeFirstPageSvg(content: ResumeContent): string {
  const { frame, lines } = composeResumeLayout(content)
  const drawn = paginate(lines, frame)
    .filter((placed) => placed.page === 0)
    .flatMap(({ baseline, line }) => line.items.map((item) => drawItem(item, frame.height - baseline)))
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${frame.width} ${frame.height}" xml:space="preserve" font-family="${FONT_FAMILY}" lang="${content.language}">`,
    `<rect width="${frame.width}" height="${frame.height}" fill="#fff"/>`,
    ...drawn,
    "</svg>",
  ].join("")
}
