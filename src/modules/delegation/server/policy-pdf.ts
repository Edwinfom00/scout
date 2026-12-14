import "server-only"
import { A4, createPdfDocument, type PdfColor } from "@/lib/pdf/pdf-document"
import { measureText, PDF_FONT_ASCENT, PDF_FONT_DESCENT, type PdfFont } from "@/lib/pdf/pdf-fonts"
import {
  flowLines,
  paginate,
  placeRuns,
  wrapRuns,
  type LayoutFrame,
  type LayoutItem,
  type LayoutLine,
  type TextRun,
  type TextStyle,
} from "@/lib/pdf/pdf-layout"
import type { PolicyBlock, PolicyDocument, PolicyLanguage, PolicyStructure } from "@/modules/delegation/@types"

export type PolicyRenderInfo = {
  version: number
  contentHash: string
  structureHash: string
  createdAt: Date
}

export type RenderedPolicy = { bytes: Uint8Array; pageCount: number }

const INK: PdfColor = [0.11, 0.11, 0.13]

const MUTED: PdfColor = [0.42, 0.42, 0.46]

const LINE: PdfColor = [0.82, 0.82, 0.85]

const BODY_SIZE = 11

const MARGIN = 72

const FRAME: LayoutFrame = {
  width: A4.width,
  height: A4.height,
  marginTop: MARGIN,
  marginBottom: MARGIN,
  marginLeft: MARGIN,
  marginRight: MARGIN,
  lineHeight: 1.42,
  firstLineAscent: PDF_FONT_ASCENT,
}

const CONTENT_WIDTH = A4.width - MARGIN * 2

const RULE_INDENT = 34

const PDF_LABELS: Record<PolicyLanguage, {
  preparedFor: (holder: string) => string
  preparedForFallback: string
  version: string
  generated: string
  sections: string
  fingerprint: string
  canonical: string
  contents: string
  about: string
  audit: string
  auditIntro: string
  page: (page: number, total: number) => string
  subject: string
  entries: {
    version: string
    generatedAt: string
    contentHash: string
    inputHash: string
    schema: string
    generator: (schema: string, generator: string, language: string) => string
    profile: string
    resume: string
    objectives: string
    geography: string
    mode: string
    templates: string
    none: string
    versionOf: (version: number) => string
    modeOf: (mode: string, catalog: string) => string
  }
}> = {
  en: {
    preparedFor: (holder) => `Prepared for ${holder}`,
    preparedForFallback: "Prepared for the account holder",
    version: "Version ",
    generated: "Generated ",
    sections: "Sections ",
    fingerprint: "Content fingerprint ",
    canonical:
      "This document is the canonical rendering of your delegation policy. Approval applies to this exact version and fingerprint. A summary is never a substitute for it.",
    contents: "Contents",
    about: "About this policy",
    audit: "Audit record",
    auditIntro: "Machine-readable references for this version. They let Scout and you verify exactly which inputs produced it.",
    page: (page, total) => `Page ${page} of ${total}`,
    subject: "Individual delegation policy for Scout",
    entries: {
      version: "Policy version",
      generatedAt: "Generated at",
      contentHash: "Content fingerprint (SHA-256)",
      inputHash: "Input fingerprint (SHA-256)",
      schema: "Schema and generator",
      generator: (schema, generator, language) => `schema ${schema}, generator ${generator}, language ${language}`,
      profile: "Professional profile",
      resume: "Master resume",
      objectives: "Career objectives",
      geography: "Geographic target",
      mode: "Working mode",
      templates: "Templates",
      none: "none",
      versionOf: (version) => `version ${version}`,
      modeOf: (mode, catalog) => `${mode}, catalog ${catalog}`,
    },
  },
  fr: {
    preparedFor: (holder) => `Préparée pour ${holder}`,
    preparedForFallback: "Préparée pour le titulaire du compte",
    version: "Version ",
    generated: "Générée le ",
    sections: "Sections ",
    fingerprint: "Empreinte du contenu ",
    canonical:
      "Ce document est le rendu de référence de votre politique de délégation. L’approbation porte sur cette version et cette empreinte exactes. Un résumé ne la remplace jamais.",
    contents: "Sommaire",
    about: "À propos de cette politique",
    audit: "Registre d’audit",
    auditIntro: "Références lisibles par machine pour cette version. Elles permettent à Scout et à vous de vérifier exactement quelles données l’ont produite.",
    page: (page, total) => `Page ${page} sur ${total}`,
    subject: "Politique de délégation individuelle pour Scout",
    entries: {
      version: "Version de la politique",
      generatedAt: "Générée le",
      contentHash: "Empreinte du contenu (SHA-256)",
      inputHash: "Empreinte des données (SHA-256)",
      schema: "Schéma et générateur",
      generator: (schema, generator, language) => `schéma ${schema}, générateur ${generator}, langue ${language}`,
      profile: "Profil professionnel",
      resume: "CV principal",
      objectives: "Objectifs de carrière",
      geography: "Cible géographique",
      mode: "Mode de travail",
      templates: "Modèles",
      none: "aucun",
      versionOf: (version) => `version ${version}`,
      modeOf: (mode, catalog) => `${mode}, catalogue ${catalog}`,
    },
  },
}

function style(font: PdfFont, size: number, color: PdfColor = INK): TextStyle {
  return { font, size, color, link: null }
}

function run(text: string, font: PdfFont = "regular", size = BODY_SIZE, color: PdfColor = INK): TextRun {
  return { text, style: style(font, size, color) }
}

function text(runs: readonly TextRun[], gapBefore: number, keep: "together" | "paragraph" = "paragraph", x = MARGIN, width = CONTENT_WIDTH) {
  return flowLines(runs, { x, width, gapBefore, keep })
}

function divider(gapBefore: number): LayoutLine {
  return {
    size: 4,
    gapBefore,
    keepWithNext: false,
    items: [{ kind: "rule", x1: MARGIN, x2: MARGIN + CONTENT_WIDTH, offset: 0, width: 0.6, color: LINE }],
  }
}

function hanging(label: string, body: string, gapBefore: number): LayoutLine[] {
  const wrapped = wrapRuns([run(body)], CONTENT_WIDTH - RULE_INDENT)
  return wrapped.map((line, index) => {
    const items: LayoutItem[] = placeRuns(line, MARGIN + RULE_INDENT)
    if (index === 0) items.unshift(...placeRuns([run(label, "bold", BODY_SIZE)], MARGIN))
    return {
      size: BODY_SIZE,
      gapBefore: index === 0 ? gapBefore : 0,
      keepWithNext: index < wrapped.length - 1 && (index === 0 || index === wrapped.length - 2 || wrapped.length <= 3),
      items,
    }
  })
}

const TABLE_GUTTER = 14

const TABLE_HEAD_SIZE = 7.5

const TABLE_CELL_SIZE = 9.5

const ROW_RULE: PdfColor = [0.9, 0.9, 0.92]

type CellStyle = { font: PdfFont; size: number; color: PdfColor }

const HEAD_STYLE: CellStyle = { font: "bold", size: TABLE_HEAD_SIZE, color: MUTED }

function cellStyle(columnIndex: number): CellStyle {
  return { font: columnIndex === 0 ? "bold" : "regular", size: TABLE_CELL_SIZE, color: INK }
}

function longestWordWidth(value: string, { font, size }: CellStyle) {
  return Math.max(0, ...value.split(/\s+/).map((word) => measureText(word, font, size)))
}

type ColumnExtent = { min: number; max: number }

function columnExtents(header: readonly string[], rows: readonly (readonly string[])[]): ColumnExtent[] {
  return header.map((label, columnIndex) => {
    const entries: [string, CellStyle][] = [
      [label.toUpperCase(), HEAD_STYLE],
      ...rows.map((row): [string, CellStyle] => [row[columnIndex] ?? "", cellStyle(columnIndex)]),
    ]
    return {
      min: Math.max(...entries.map(([value, style]) => longestWordWidth(value, style))) + TABLE_GUTTER,
      max: Math.max(...entries.map(([value, { font, size }]) => measureText(value, font, size))) + TABLE_GUTTER,
    }
  })
}

function columnWidths(header: readonly string[], rows: readonly (readonly string[])[]): number[] {
  const extents = columnExtents(header, rows)
  const widths: (number | null)[] = extents.map(() => null)
  let remaining = CONTENT_WIDTH
  let settled = true
  while (settled) {
    settled = false
    const open = extents.flatMap((extent, index) => (widths[index] === null ? [{ extent, index }] : []))
    if (open.length === 0) break
    const fairShare = remaining / open.length
    for (const { extent, index } of open) {
      if (extent.max > fairShare) continue
      widths[index] = extent.max
      remaining -= extent.max
      settled = true
    }
  }
  const open = extents.flatMap((extent, index) => (widths[index] === null ? [{ extent, index }] : []))
  const openMax = open.reduce((total, { extent }) => total + extent.max, 0)
  const openMin = open.reduce((total, { extent }) => total + extent.min, 0)
  for (const { extent, index } of open) {
    widths[index] =
      remaining >= openMin
        ? Math.max(extent.min, (remaining * extent.max) / openMax)
        : (remaining * extent.min) / openMin
  }
  const resolved = widths.map((width) => width ?? 0)
  const total = resolved.reduce((sum, width) => sum + width, 0)
  return resolved.map((width) => (width * CONTENT_WIDTH) / total)
}

function tableRow(
  cells: readonly string[],
  widths: readonly number[],
  styleOf: (columnIndex: number) => CellStyle,
  gapBefore: number,
): LayoutLine[] {
  const wrappedCells = cells.map((cell, index) => {
    const { font, size, color } = styleOf(index)
    return wrapRuns([run(cell, font, size, color)], widths[index] - TABLE_GUTTER)
  })
  const size = Math.max(...cells.map((_, index) => styleOf(index).size))
  const height = Math.max(1, ...wrappedCells.map((cell) => cell.length))
  const offsets = widths.map((_, index) => MARGIN + widths.slice(0, index).reduce((total, width) => total + width, 0))
  return Array.from({ length: height }, (_, lineIndex) => ({
    size,
    gapBefore: lineIndex === 0 ? gapBefore : 0,
    keepWithNext: lineIndex < height - 1,
    items: wrappedCells.flatMap((cell, cellIndex) => (cell[lineIndex] ? placeRuns(cell[lineIndex], offsets[cellIndex]) : [])),
  }))
}

function tableRule(gapBefore: number, color: PdfColor, width: number, keepWithNext: boolean): LayoutLine {
  return {
    size: 4,
    gapBefore,
    keepWithNext,
    items: [{ kind: "rule", x1: MARGIN, x2: MARGIN + CONTENT_WIDTH, offset: 0, width, color }],
  }
}

function tableLines(header: readonly string[], rows: readonly (readonly string[])[]): LayoutLine[] {
  const widths = columnWidths(header, rows)
  const head = tableRow(header.map((cell) => cell.toUpperCase()), widths, () => HEAD_STYLE, 14)
  head[head.length - 1] = { ...head[head.length - 1], keepWithNext: true }
  const lines: LayoutLine[] = [...head, tableRule(3, LINE, 0.8, true)]
  rows.forEach((row, index) => {
    if (index > 0) lines.push(tableRule(5, ROW_RULE, 0.4, false))
    lines.push(...tableRow(row, widths, cellStyle, index === 0 ? 4 : 5))
  })
  lines.push(tableRule(5, LINE, 0.6, false))
  return lines
}

function blockLines(block: PolicyBlock): LayoutLine[] {
  if (block.kind === "paragraph") return text([run(block.text)], 9)
  if (block.kind === "facts") {
    return block.items.flatMap((item, index) => text([run(`${item.label}: `, "bold"), run(item.value)], index === 0 ? 10 : 3))
  }
  if (block.kind === "rules") return block.items.flatMap((item, index) => hanging(item.id, item.text, index === 0 ? 10 : 6))
  return tableLines(block.header, block.rows)
}

type PdfLabels = (typeof PDF_LABELS)[PolicyLanguage]

function titleLines(document: PolicyDocument, structure: PolicyStructure, info: PolicyRenderInfo, labels: PdfLabels): LayoutLine[] {
  const holder = structure.context.holder.name
  return [
    ...text([run("SCOUT", "bold", 9, MUTED)], 160),
    ...text([run(document.title, "bold", 28)], 14, "together"),
    ...text([run(holder ? labels.preparedFor(holder) : labels.preparedForFallback, "regular", 13, MUTED)], 10),
    divider(28),
    ...text([run(labels.version, "bold"), run(String(info.version))], 14),
    ...text([run(labels.generated, "bold"), run(`${info.createdAt.toISOString().slice(0, 10)} (UTC)`)], 4),
    ...text([run(labels.sections, "bold"), run(String(document.sections.length))], 4),
    ...text([run(labels.fingerprint, "bold"), run(info.contentHash, "regular", 8, MUTED)], 4),
    ...text([run(labels.canonical, "italic", 10, MUTED)], 40),
  ]
}

function contentsLines(document: PolicyDocument, labels: PdfLabels): LayoutLine[] {
  return [
    ...text([run(labels.contents, "bold", 18)], 0, "together"),
    divider(12),
    ...hanging("", labels.about, 10),
    ...document.sections.flatMap((section) => hanging(`${section.number}.`, section.title, 7)),
    ...hanging("", labels.audit, 7),
  ]
}

function bodyLines(document: PolicyDocument, labels: PdfLabels): LayoutLine[] {
  const lines: LayoutLine[] = [...text([run(labels.about, "bold", 16)], 0, "together"), ...document.preamble.flatMap(blockLines)]
  for (const section of document.sections) {
    const heading = text([run(`${section.number}. ${section.title}`, "bold", 14)], 30, "together")
    heading[heading.length - 1] = { ...heading[heading.length - 1], keepWithNext: true }
    const summary = text([run(section.summary, "italic", 10.5, MUTED)], 5, "together")
    summary[summary.length - 1] = { ...summary[summary.length - 1], keepWithNext: true }
    lines.push(...heading, ...summary, ...section.blocks.flatMap(blockLines))
  }
  return lines
}

function auditLines(structure: PolicyStructure, info: PolicyRenderInfo, labels: PdfLabels): LayoutLine[] {
  const { context, authority } = structure
  const { entries: names } = labels
  const entries: [string, string][] = [
    [names.version, String(info.version)],
    [names.generatedAt, info.createdAt.toISOString()],
    [names.contentHash, info.contentHash],
    [names.inputHash, info.structureHash],
    [names.schema, names.generator(structure.schemaVersion, structure.generatorVersion, structure.language)],
    [names.profile, names.versionOf(context.evidence.profileVersion)],
    [names.resume, context.evidence.resume ? context.evidence.resume.contentHash : names.none],
    [names.objectives, names.versionOf(context.career.version)],
    [names.geography, names.versionOf(context.geography.version)],
    [names.mode, names.modeOf(authority.mode, authority.catalogVersion)],
    [names.templates, context.templates.map((template) => `${template.templateKey} v${template.version}`).join(", ")],
  ]
  return [
    ...text([run(labels.audit, "bold", 16)], 0, "together"),
    ...text([run(labels.auditIntro, "regular", 10, MUTED)], 8),
    divider(10),
    ...entries.flatMap(([label, value], index) => [
      ...text([run(label.toUpperCase(), "bold", 8, MUTED)], index === 0 ? 10 : 9, "together"),
      ...text([run(value, "regular", 9.5)], 2),
    ]),
  ]
}

function footer(documentTitle: string, version: number, page: number, total: number, labels: PdfLabels): { text: string; x: number }[] {
  const left = `${documentTitle} · ${labels.version}${version}`
  const right = labels.page(page, total)
  return [
    { text: left, x: MARGIN },
    { text: right, x: A4.width - MARGIN - measureText(right, "regular", 8) },
  ]
}

export function renderPolicyPdf(document: PolicyDocument, structure: PolicyStructure, info: PolicyRenderInfo): RenderedPolicy {
  const labels = PDF_LABELS[structure.language] ?? PDF_LABELS.en
  const parts = [
    titleLines(document, structure, info, labels),
    contentsLines(document, labels),
    bodyLines(document, labels),
    auditLines(structure, info, labels),
  ]
  const placedParts = parts.map((lines) => paginate(lines, FRAME))
  const pageCounts = placedParts.map((placed) => Math.max(1, ...placed.map((entry) => entry.page + 1)))
  const total = pageCounts.reduce((sum, count) => sum + count, 0)
  const pdf = createPdfDocument()
  const pages = Array.from({ length: total }, () => pdf.addPage())

  let offset = 0
  placedParts.forEach((placed, partIndex) => {
    for (const { page, baseline, line } of placed) {
      const target = pages[offset + page]
      for (const item of line.items) {
        if (item.kind === "rule") {
          pdf.drawLine(target, [item.x1, baseline - item.offset], [item.x2, baseline - item.offset], item.width, item.color)
          continue
        }
        pdf.drawText(target, item.x, baseline, item.text, item.style.font, item.style.size, item.style.color)
      }
    }
    offset += pageCounts[partIndex]
  })

  pages.forEach((page, index) => {
    if (index === 0) return
    const baseline = MARGIN / 2 - 8 * PDF_FONT_DESCENT
    pdf.drawLine(page, [MARGIN, baseline + 14], [A4.width - MARGIN, baseline + 14], 0.4, LINE)
    for (const entry of footer(document.title, info.version, index + 1, total, labels)) {
      pdf.drawText(page, entry.x, baseline, entry.text, "regular", 8, MUTED)
    }
  })

  const bytes = pdf.toBytes({
    title: `${document.title} · ${labels.version}${info.version}`,
    author: structure.context.holder.name,
    subject: labels.subject,
    language: structure.language,
    createdAt: info.createdAt,
  })
  return { bytes, pageCount: total }
}
