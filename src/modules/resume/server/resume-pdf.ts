import "server-only"
import enMessages from "@/i18n/messages/en.json"
import frMessages from "@/i18n/messages/fr.json"
import type { ResumeContent, ResumeLanguage, ResumeSection } from "@/modules/resume/@types"
import { RESUME_LABELS, RESUME_TEMPLATES } from "@/modules/resume/constants/templates"
import { A4, createPdfDocument, type PdfColor, type PdfPage } from "@/modules/resume/server/pdf-document"
import { measureText, type PdfFont } from "@/modules/resume/server/pdf-fonts"

const MARGIN = 50
const CONTENT_WIDTH = A4.width - MARGIN * 2
const TEXT_COLOR: PdfColor = [0.1, 0.1, 0.1]
const MUTED_COLOR: PdfColor = [0.38, 0.38, 0.38]
const BULLET_INDENT = 12
const SEPARATOR = " · "

type Template = (typeof RESUME_TEMPLATES)[keyof typeof RESUME_TEMPLATES]

type Labels = (typeof RESUME_LABELS)[ResumeLanguage]

const FIELD_OF_STUDY_LABELS: Record<ResumeLanguage, Record<string, string>> = {
  en: enMessages.onboarding.profile.fieldOfStudy.options,
  fr: frMessages.onboarding.profile.fieldOfStudy.options,
}

export function fieldOfStudyLabel(value: string | null, language: ResumeLanguage) {
  if (value === null) return null
  return FIELD_OF_STUDY_LABELS[language][value] ?? value
}

export type RenderedResume = { bytes: Uint8Array; pageCount: number }

export function wrapText(text: string, font: PdfFont, size: number, width: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split(/\r?\n/u)) {
    let line = ""
    for (const word of paragraph.split(/\s+/u).filter((part) => part !== "")) {
      const candidate = line === "" ? word : `${line} ${word}`
      if (measureText(candidate, font, size) <= width) {
        line = candidate
        continue
      }
      if (line !== "") lines.push(line)
      line = ""
      let rest = word
      while (measureText(rest, font, size) > width) {
        let cut = rest.length - 1
        while (cut > 1 && measureText(rest.slice(0, cut), font, size) > width) cut -= 1
        lines.push(rest.slice(0, cut))
        rest = rest.slice(cut)
      }
      line = rest
    }
    if (line !== "") lines.push(line)
  }
  return lines
}

export function formatMonth(month: string | null, labels: Labels) {
  if (month === null) return null
  const [year, value] = month.split("-")
  const index = Number(value) - 1
  return labels.months[index] === undefined ? year : `${labels.months[index]} ${year}`
}

function formatRange(start: string | null, end: string | null, labels: Labels, current = false) {
  if (start === null && end === null) return null
  if (start === null) return end
  return `${start} – ${current ? labels.present : (end ?? labels.present)}`
}

function joinPresent(parts: readonly (string | null | undefined)[]) {
  return parts.filter((part): part is string => typeof part === "string" && part.trim() !== "").join(SEPARATOR)
}

function createLayout(template: Template, title: string) {
  const document = createPdfDocument()
  let page: PdfPage = document.addPage()
  let y = A4.height - MARGIN
  const lineHeight = (size: number) => size * template.lineGap

  function ensure(height: number) {
    if (y - height >= MARGIN) return
    page = document.addPage()
    y = A4.height - MARGIN
  }

  function paragraph(text: string, options: { font?: PdfFont; size?: number; color?: PdfColor; indent?: number } = {}) {
    const font = options.font ?? "regular"
    const size = options.size ?? template.bodySize
    const indent = options.indent ?? 0
    for (const line of wrapText(text, font, size, CONTENT_WIDTH - indent)) {
      ensure(lineHeight(size))
      y -= lineHeight(size)
      document.drawText(page, MARGIN + indent, y + size * 0.25, line, font, size, options.color ?? TEXT_COLOR)
    }
  }

  function bullet(text: string) {
    const size = template.bodySize
    const lines = wrapText(text, "regular", size, CONTENT_WIDTH - BULLET_INDENT)
    lines.forEach((line, index) => {
      ensure(lineHeight(size))
      y -= lineHeight(size)
      if (index === 0) document.drawText(page, MARGIN + 2, y + size * 0.25, "•", "regular", size, template.accent)
      document.drawText(page, MARGIN + BULLET_INDENT, y + size * 0.25, line, "regular", size, TEXT_COLOR)
    })
  }

  function row(left: string, right: string | null, font: PdfFont = "bold") {
    const size = template.bodySize + 0.5
    const rightWidth = right === null ? 0 : measureText(right, "regular", template.bodySize) + 12
    const lines = wrapText(left, font, size, CONTENT_WIDTH - rightWidth)
    lines.forEach((line, index) => {
      ensure(lineHeight(size))
      y -= lineHeight(size)
      document.drawText(page, MARGIN, y + size * 0.25, line, font, size, TEXT_COLOR)
      if (index === 0 && right !== null) {
        const width = measureText(right, "regular", template.bodySize)
        document.drawText(page, MARGIN + CONTENT_WIDTH - width, y + size * 0.25, right, "regular", template.bodySize, MUTED_COLOR)
      }
    })
  }

  function heading(text: string) {
    const size = template.headingSize
    ensure(template.sectionGap + lineHeight(size) * 3)
    y -= template.sectionGap
    y -= lineHeight(size)
    document.drawText(page, MARGIN, y + size * 0.25, template.uppercaseHeadings ? text.toUpperCase() : text, "bold", size, template.accent)
    if (template.headingRule) {
      y -= 3
      document.drawLine(page, [MARGIN, y], [MARGIN + CONTENT_WIDTH, y], 0.6, template.accent)
    }
    y -= 2
  }

  function gap(points: number) {
    y -= points
  }

  function header(name: string | null, headline: string | null) {
    if (name !== null) {
      y -= template.nameSize
      document.drawText(page, MARGIN, y, name, "bold", template.nameSize, template.accent)
      y -= template.nameSize * 0.3
    }
    if (headline !== null) paragraph(headline, { size: template.bodySize + 2, color: MUTED_COLOR })
  }

  return {
    paragraph,
    bullet,
    row,
    heading,
    gap,
    header,
    finish: (createdAt: Date): RenderedResume => ({
      bytes: document.toBytes({ title, createdAt }),
      pageCount: document.pageCount(),
    }),
  }
}

type Layout = ReturnType<typeof createLayout>

function hasSection(content: ResumeContent, section: ResumeSection) {
  if (section === "summary") return content.summary !== null
  return content[section].length > 0
}

function renderSection(layout: Layout, content: ResumeContent, section: ResumeSection, labels: Labels, template: Template) {
  layout.heading(labels.sections[section])
  if (section === "summary" && content.summary !== null) layout.paragraph(content.summary.text)

  if (section === "experiences") {
    content.experiences.forEach((item, index) => {
      if (index > 0) layout.gap(6)
      layout.row(item.title, formatRange(formatMonth(item.startMonth, labels), formatMonth(item.endMonth, labels), labels, item.current))
      const employment = item.employmentType === null ? null : labels.employmentTypes[item.employmentType as keyof Labels["employmentTypes"]]
      layout.paragraph(joinPresent([item.organization, item.location, employment]), { color: MUTED_COLOR })
      if (item.description !== null) layout.paragraph(item.description.text)
      item.bullets.forEach((bullet) => layout.bullet(bullet.text))
    })
  }

  if (section === "projects") {
    content.projects.forEach((item, index) => {
      if (index > 0) layout.gap(6)
      layout.row(joinPresent([item.name, item.role]), formatRange(formatMonth(item.startMonth, labels), formatMonth(item.endMonth, labels), labels))
      if (item.url !== null) layout.paragraph(item.url, { color: MUTED_COLOR })
      if (item.description !== null) layout.paragraph(item.description.text)
      if (item.skills.length > 0) layout.paragraph(item.skills.join(SEPARATOR), { color: MUTED_COLOR })
    })
  }

  if (section === "education") {
    content.education.forEach((item, index) => {
      if (index > 0) layout.gap(4)
      const years = [item.startYear, item.endYear].filter((year) => year !== null).join(" – ")
      layout.row(item.qualification, years === "" ? null : years)
      layout.paragraph(joinPresent([item.institution, fieldOfStudyLabel(item.fieldOfStudy, content.language)]), {
        color: MUTED_COLOR,
      })
    })
  }

  if (section === "certifications") {
    content.certifications.forEach((item) => {
      layout.row(item.name, formatMonth(item.issueMonth, labels))
      const expiry = item.expiryMonth === null ? null : `${labels.expires} ${formatMonth(item.expiryMonth, labels)}`
      const details = joinPresent([item.issuer, expiry, item.credentialUrl])
      if (details !== "") layout.paragraph(details, { color: MUTED_COLOR })
    })
  }

  if (section === "skills") {
    if (template.skillsInline) layout.paragraph(content.skills.map((item) => item.name).join(SEPARATOR))
    else content.skills.forEach((item) => layout.bullet(item.name))
  }

  if (section === "languages") {
    layout.paragraph(
      content.languages
        .map((item) =>
          item.level === null ? item.name : `${item.name} (${labels.languageLevels[item.level as keyof Labels["languageLevels"]] ?? item.level})`,
        )
        .join(SEPARATOR),
    )
  }

  if (section === "links") {
    content.links.forEach((item) =>
      layout.paragraph(`${labels.linkKinds[item.kind as keyof Labels["linkKinds"]] ?? item.kind}: ${item.url}`),
    )
  }
}

export function renderResumePdf(content: ResumeContent, createdAt: Date): RenderedResume {
  const template = RESUME_TEMPLATES[content.template.key]
  const labels = RESUME_LABELS[content.language]
  const layout = createLayout(template, content.holderName ?? content.headline?.text ?? "Resume")
  layout.header(content.holderName, content.headline?.text ?? null)
  for (const section of template.sections) {
    if (hasSection(content, section)) renderSection(layout, content, section, labels, template)
  }
  return layout.finish(createdAt)
}
