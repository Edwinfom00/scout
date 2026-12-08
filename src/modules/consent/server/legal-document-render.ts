import "server-only"
import { createHash } from "node:crypto"
import type {
  AnyLegalDocumentVersion,
  LegalDocumentBlock,
  LegalDocumentLanguage,
} from "@/modules/consent/@types"

const DRAFT_BANNER = "**DRAFT FOR DISCUSSION — NOT APPROVED TERMS — NOT LEGAL ADVICE**"

const LANGUAGE_NAMES: Record<LegalDocumentLanguage, string> = {
  en: "English",
}

function renderTableRow(cells: readonly string[]) {
  return `| ${cells.join(" | ")} |`
}

function renderBlock(block: LegalDocumentBlock) {
  switch (block.kind) {
    case "paragraph":
      return block.text
    case "list":
      return block.items.map((item) => `- ${item}`).join("\n")
    case "table":
      return [
        renderTableRow(block.header),
        renderTableRow(block.header.map(() => "---")),
        ...block.rows.map(renderTableRow),
      ].join("\n")
  }
}

function renderMetadata(document: AnyLegalDocumentVersion) {
  const isDraft = document.status === "draft"
  return renderBlock({
    kind: "table",
    header: ["Field", "Value"],
    rows: [
      ["Version", `\`${document.version}\``],
      ["Status", isDraft ? "Draft, not approved" : "Published"],
      [
        "Effective date",
        document.effectiveAt ?? "Not effective until professional review and publication",
      ],
      ["Language", LANGUAGE_NAMES[document.language]],
      [
        "Renewed acceptance",
        document.reconsent === "required" ? "Required for this version" : "Not required",
      ],
    ],
  })
}

export function renderLegalDocumentMarkdown(document: AnyLegalDocumentVersion) {
  const parts = [`# ${document.title}`]

  if (document.status === "draft") parts.push(DRAFT_BANNER)

  parts.push(...document.preamble.map(renderBlock))
  parts.push(renderMetadata(document))
  parts.push("## Contents")
  parts.push(document.sections.map((section, index) => `${index + 1}. ${section.title}`).join("\n"))

  document.sections.forEach((section, index) => {
    parts.push(`## ${index + 1}. ${section.title}`)
    parts.push(...section.blocks.map(renderBlock))
  })

  return `${parts.join("\n\n")}\n`
}

export function computeLegalDocumentHash(document: AnyLegalDocumentVersion) {
  return createHash("sha256").update(renderLegalDocumentMarkdown(document), "utf8").digest("hex")
}

function blockText(block: LegalDocumentBlock) {
  switch (block.kind) {
    case "paragraph":
      return block.text
    case "list":
      return block.items.join(" ")
    case "table":
      return block.rows.flat().join(" ")
  }
}

export function countSubstantiveWords(document: AnyLegalDocumentVersion) {
  return document.sections
    .flatMap((section) => section.blocks.map(blockText))
    .join(" ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}

export function legalDocumentFileName(document: AnyLegalDocumentVersion) {
  return `scout-${document.kind.replaceAll("_", "-")}-${document.version}.md`
}
