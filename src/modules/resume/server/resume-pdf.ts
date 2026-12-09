import "server-only"
import enMessages from "@/i18n/messages/en.json"
import frMessages from "@/i18n/messages/fr.json"
import type { ResumeContent, ResumeLanguage, ResumeSection, ResumeTemplateDesign } from "@/modules/resume/@types"
import { RESUME_LABELS, RESUME_TEMPLATES } from "@/modules/resume/constants/templates"
import { A4 } from "@/modules/resume/server/pdf-document"
import { measureText, type PdfFont } from "@/modules/resume/server/pdf-fonts"
import {
  flowLines,
  renderLayout,
  type LayoutFrame,
  type LayoutLine,
  type TextRun,
  type TextStyle,
} from "@/modules/resume/server/pdf-layout"

const SEPARATOR = " · "
const RANGE_SEPARATOR = " – "
const BULLET_MARKER = "•"

type Labels = (typeof RESUME_LABELS)[ResumeLanguage]

type Design = ResumeTemplateDesign

type Tone = "text" | "muted" | "accent"

const FIELD_OF_STUDY_LABELS: Record<ResumeLanguage, Record<string, string>> = {
  en: enMessages.onboarding.profile.fieldOfStudy.options,
  fr: frMessages.onboarding.profile.fieldOfStudy.options,
}

export function fieldOfStudyLabel(value: string | null, language: ResumeLanguage) {
  if (value === null) return null
  return FIELD_OF_STUDY_LABELS[language][value] ?? value
}

export type RenderedResume = { bytes: Uint8Array; pageCount: number }

export function formatMonth(month: string | null, labels: Labels) {
  if (month === null) return null
  const [year, value] = month.split("-")
  const index = Number(value) - 1
  return labels.months[index] === undefined ? year : `${labels.months[index]} ${year}`
}

export function formatNumericMonth(month: string | null) {
  if (month === null) return null
  const [year, value] = month.split("-")
  return value === undefined ? year : `${value.padStart(2, "0")}/${year}`
}

function formatDate(month: string | null, design: Design, labels: Labels) {
  return design.dates.style === "numeric" ? formatNumericMonth(month) : formatMonth(month, labels)
}

function formatRange(start: string | null, end: string | null, labels: Labels, current = false) {
  if (start === null && end === null) return null
  if (start === null) return end
  return `${start}${RANGE_SEPARATOR}${current ? labels.present : (end ?? labels.present)}`
}

function formatYears(start: number | null, end: number | null) {
  const years = [start, end].filter((year): year is number => year !== null)
  return years.length === 0 ? null : years.join(RANGE_SEPARATOR)
}

export function linkLabel(url: string) {
  return url
    .trim()
    .replace(/^mailto:/iu, "")
    .replace(/^https?:\/\//iu, "")
    .replace(/\/+$/u, "")
}

function present(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== ""
}

function createComposer(design: Design, language: ResumeLanguage) {
  const left = design.page.marginLeft
  const right = A4.width - design.page.marginRight
  const width = right - left
  const lines: LayoutLine[] = []

  function style(font: PdfFont, size: number, tone: Tone, link: string | null = null): TextStyle {
    return { font, size, color: design.colors[tone], link }
  }

  function run(text: string, font: PdfFont, size: number, tone: Tone, link: string | null = null): TextRun {
    return { text, style: style(font, size, tone, link) }
  }

  function flow(runs: readonly TextRun[], gapBefore: number, keep: "together" | "paragraph" = "together", indent = 0) {
    if (runs.every((entry) => entry.text.trim() === "")) return []
    return flowLines(runs, { x: left + indent, width: width - indent, gapBefore, keep })
  }

  function keepAll(block: LayoutLine[]) {
    block.forEach((line) => {
      line.keepWithNext = true
    })
    return block
  }

  function push(block: readonly LayoutLine[]) {
    lines.push(...block)
  }

  function heading(title: string) {
    const text = design.heading.uppercase ? title.toLocaleUpperCase(language) : title
    const [line] = flow([run(text, "bold", design.type.heading, "accent")], design.spacing.section)
    const rule = design.heading.rule
    if (rule !== null) {
      line.items = [
        ...line.items,
        {
          kind: "rule",
          x1: left - rule.overshoot,
          x2: right + rule.overshoot,
          offset: rule.offset,
          width: rule.width,
          color: design.colors.accent,
        },
      ]
    }
    line.keepWithNext = true
    push([line])
  }

  function titleRow(runs: readonly TextRun[], date: string | null, gapBefore: number) {
    const dateStyle = style("regular", design.type.body, "muted")
    const dateRight = right - design.dates.rightInset
    const dateWidth = date === null ? 0 : measureText(date, dateStyle.font, dateStyle.size)
    const titleWidth = date === null ? width : dateRight - dateWidth - design.dates.gap - left
    const block = flowLines(runs, { x: left, width: titleWidth, gapBefore, keep: "together" })
    if (date !== null && block.length > 0) {
      block[0].items = [...block[0].items, { kind: "text", x: dateRight - dateWidth, text: date, style: dateStyle }]
    }
    return keepAll(block)
  }

  function bullet(runs: readonly TextRun[], gapBefore: number) {
    const block = flow(runs, gapBefore, "together", design.bullet.textIndent)
    if (block.length === 0) return block
    block[0].items = [
      { kind: "text", x: left + design.bullet.markerOffset, text: BULLET_MARKER, style: style("regular", design.type.body, "text") },
      ...block[0].items,
    ]
    return block
  }

  function entry(header: readonly LayoutLine[][], items: readonly LayoutLine[][]) {
    const head = header.flat()
    keepAll(head)
    const body = items.filter((item) => item.length > 0)
    if (body.length === 0 && head.length > 0) head[head.length - 1].keepWithNext = false
    push(head)
    body.forEach(push)
  }

  return { left, width, run, flow, keepAll, push, heading, titleRow, bullet, entry, lines }
}

type Composer = ReturnType<typeof createComposer>

function hasSection(content: ResumeContent, section: ResumeSection, design: Design) {
  if (section === "summary") return content.summary !== null
  if (section === "links" && design.links === "header") return false
  return content[section].length > 0
}

function composeHeader(composer: Composer, content: ResumeContent, design: Design) {
  const { run, flow, keepAll, push } = composer
  const block: LayoutLine[] = []
  if (content.holderName !== null) block.push(...flow([run(content.holderName, "bold", design.type.name, "accent")], 0))
  if (content.headline !== null) {
    block.push(...flow([run(content.headline.text, "regular", design.type.headline, "muted")], design.spacing.headline))
  }
  if (design.links === "header" && content.links.length > 0) {
    const runs = content.links.flatMap((link, index) => [
      ...(index > 0 ? [run(design.contactSeparator, "regular", design.type.contact, "muted")] : []),
      run(linkLabel(link.url), "regular", design.type.contact, "accent", link.url),
    ])
    block.push(...flow(runs, design.spacing.contact))
  }
  keepAll(block)
  if (block.length > 0) block[block.length - 1].keepWithNext = false
  push(block)
}

function composeExperiences(composer: Composer, content: ResumeContent, design: Design, labels: Labels) {
  const { run, flow, titleRow, bullet, entry } = composer
  const { type, spacing } = design
  content.experiences.forEach((item, index) => {
    const range = formatRange(formatDate(item.startMonth, design, labels), formatDate(item.endMonth, design, labels), labels, item.current)
    const employment =
      item.employmentType === null ? null : labels.employmentTypes[item.employmentType as keyof Labels["employmentTypes"]] ?? null
    const subtitle = [
      run(item.organization, "italic", type.body, "accent"),
      ...[item.location, employment].filter(present).map((part) => run(`${SEPARATOR}${part}`, "italic", type.body, "muted")),
    ]
    const items: LayoutLine[][] = []
    if (item.description !== null) {
      items.push(flow([run(item.description.text, "regular", type.body, "text")], spacing.firstItem, "paragraph", design.bullet.textIndent))
    }
    item.bullets.forEach((text) =>
      items.push(bullet([run(text.text, "regular", type.body, "text")], items.length === 0 ? spacing.firstItem : spacing.item)),
    )
    entry(
      [titleRow([run(item.title, "bold", type.title, "text")], range, index === 0 ? spacing.afterHeading : spacing.entry), flow(subtitle, spacing.subtitle)],
      items,
    )
  })
}

function composeProjects(composer: Composer, content: ResumeContent, design: Design, labels: Labels) {
  const { run, flow, titleRow, bullet, entry } = composer
  const { type, spacing } = design
  content.projects.forEach((item, index) => {
    const range = formatRange(formatDate(item.startMonth, design, labels), formatDate(item.endMonth, design, labels), labels)
    const meta = [
      ...(range === null ? [] : [run(range, "regular", type.body, "muted")]),
      ...(item.url === null
        ? []
        : [
            ...(range === null ? [] : [run(SEPARATOR, "regular", type.body, "muted")]),
            run(linkLabel(item.url), "regular", type.body, "accent", item.url),
          ]),
    ]
    const header = [
      titleRow([run(item.name, "bold", type.title, "text")], null, index === 0 ? spacing.afterHeading : spacing.entry),
      flow(meta, spacing.meta),
      item.role === null ? [] : flow([run(`${labels.role}: ${item.role}`, "italic", type.body, "accent")], spacing.role),
    ]
    const items: LayoutLine[][] = []
    if (item.description !== null) items.push(bullet([run(item.description.text, "regular", type.body, "text")], spacing.projectFirstItem))
    if (item.skills.length > 0) {
      items.push(
        bullet(
          [run(`${labels.technologies}: ${item.skills.join(", ")}`, "regular", type.body, "text")],
          items.length === 0 ? spacing.projectFirstItem : spacing.item,
        ),
      )
    }
    entry(header, items)
  })
}

function composeEducation(composer: Composer, content: ResumeContent, design: Design) {
  const { run, flow, titleRow, entry } = composer
  const { type, spacing } = design
  content.education.forEach((item, index) => {
    const field = fieldOfStudyLabel(item.fieldOfStudy, content.language)
    const title = present(field) ? `${item.qualification}${RANGE_SEPARATOR}${field}` : item.qualification
    entry(
      [
        titleRow([run(title, "bold", type.minorTitle, "text")], formatYears(item.startYear, item.endYear), index === 0 ? spacing.afterHeading : spacing.minorEntry),
        flow([run(item.institution, "italic", type.body, "accent")], spacing.subtitle),
      ],
      [],
    )
  })
}

function composeCertifications(composer: Composer, content: ResumeContent, design: Design, labels: Labels) {
  const { run, flow, titleRow, entry } = composer
  const { type, spacing } = design
  content.certifications.forEach((item, index) => {
    const expiry = item.expiryMonth === null ? null : `${labels.expires} ${formatDate(item.expiryMonth, design, labels)}`
    const details = [
      ...(item.issuer === null ? [] : [run(item.issuer, "italic", type.body, "accent")]),
      ...(expiry === null ? [] : [run(`${item.issuer === null ? "" : SEPARATOR}${expiry}`, "italic", type.body, "muted")]),
      ...(item.credentialUrl === null
        ? []
        : [
            ...(item.issuer === null && expiry === null ? [] : [run(SEPARATOR, "italic", type.body, "muted")]),
            run(linkLabel(item.credentialUrl), "italic", type.body, "accent", item.credentialUrl),
          ]),
    ]
    entry(
      [
        titleRow([run(item.name, "bold", type.minorTitle, "text")], formatDate(item.issueMonth, design, labels), index === 0 ? spacing.afterHeading : spacing.minorEntry),
        flow(details, spacing.subtitle),
      ],
      [],
    )
  })
}

function composeLabeledLines(composer: Composer, design: Design, entries: readonly { label: string; value: string | null; link?: string }[]) {
  const { run, flow, push } = composer
  const { type, spacing } = design
  entries.forEach((item, index) => {
    const runs =
      item.value === null
        ? [run(item.label, "bold", type.body, "text")]
        : [run(`${item.label}:`, "bold", type.body, "text"), run(` ${item.value}`, "regular", type.body, item.link === undefined ? "text" : "accent", item.link ?? null)]
    push(flow(runs, index === 0 ? spacing.afterHeading : spacing.group))
  })
}

function composeSection(composer: Composer, content: ResumeContent, section: ResumeSection, design: Design, labels: Labels) {
  const { run, flow, push } = composer
  composer.heading(labels.sections[section])
  if (section === "summary" && content.summary !== null) {
    push(flow([run(content.summary.text, "regular", design.type.body, "text")], design.spacing.afterHeading, "paragraph"))
  }
  if (section === "experiences") composeExperiences(composer, content, design, labels)
  if (section === "projects") composeProjects(composer, content, design, labels)
  if (section === "education") composeEducation(composer, content, design)
  if (section === "certifications") composeCertifications(composer, content, design, labels)
  if (section === "skills") {
    push(flow([run(content.skills.map((item) => item.name).join(", "), "regular", design.type.body, "text")], design.spacing.afterHeading, "paragraph"))
  }
  if (section === "languages") {
    composeLabeledLines(
      composer,
      design,
      content.languages.map((item) => ({
        label: item.name,
        value: item.level === null ? null : (labels.languageLevels[item.level as keyof Labels["languageLevels"]] ?? item.level),
      })),
    )
  }
  if (section === "links") {
    composeLabeledLines(
      composer,
      design,
      content.links.map((item) => ({
        label: labels.linkKinds[item.kind as keyof Labels["linkKinds"]] ?? item.kind,
        value: linkLabel(item.url),
        link: item.url,
      })),
    )
  }
}

export function composeResumeLayout(content: ResumeContent): { frame: LayoutFrame; lines: readonly LayoutLine[] } {
  const template = RESUME_TEMPLATES[content.template.key]
  const design: Design = template.design
  const labels = RESUME_LABELS[content.language]
  const composer = createComposer(design, content.language)
  composeHeader(composer, content, design)
  for (const section of template.sections) {
    if (hasSection(content, section, design)) composeSection(composer, content, section, design, labels)
  }
  return {
    frame: { width: A4.width, height: A4.height, ...design.page, lineHeight: design.lineHeight, firstLineAscent: design.firstLineAscent },
    lines: composer.lines,
  }
}

export function renderResumePdf(content: ResumeContent, createdAt: Date): RenderedResume {
  const { frame, lines } = composeResumeLayout(content)
  return renderLayout(lines, frame, {
    title: content.holderName ?? content.headline?.text ?? "Resume",
    author: content.holderName,
    subject: content.headline?.text ?? null,
    language: content.language,
    createdAt,
  })
}
