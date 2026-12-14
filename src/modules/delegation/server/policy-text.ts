import "server-only"
import type { PolicyBlock, PolicyLanguage } from "@/modules/delegation/@types"

const LOCALES: Record<PolicyLanguage, string> = { en: "en-US", fr: "fr-FR" }

const CONJUNCTIONS: Record<PolicyLanguage, { and: string; or: string }> = {
  en: { and: "and", or: "or" },
  fr: { and: "et", or: "ou" },
}

export function createPolicyText(language: PolicyLanguage) {
  const countries = new Intl.DisplayNames([language], { type: "region", fallback: "code" })
  const numbers = new Intl.NumberFormat(LOCALES[language])

  function tx(english: string, french: string) {
    return language === "fr" ? french : english
  }

  function joinList(items: readonly string[], conjunction: "and" | "or" = "and") {
    const word = CONJUNCTIONS[language][conjunction]
    if (items.length === 0) return ""
    if (items.length === 1) return items[0]
    if (items.length === 2) return `${items[0]} ${word} ${items[1]}`
    const serialComma = language === "en" ? "," : ""
    return `${items.slice(0, -1).join(", ")}${serialComma} ${word} ${items.at(-1)}`
  }

  function list(items: readonly string[], empty: string) {
    return items.length === 0 ? empty : joinList(items)
  }

  function countryName(code: string) {
    try {
      return countries.of(code.toUpperCase()) ?? code
    } catch {
      return code
    }
  }

  function formatAmount(value: number) {
    return numbers.format(value).replace(/[  ]/g, " ")
  }

  function label(labels: Record<string, readonly [string, string]>, value: string) {
    const entry = labels[value]
    return entry ? tx(entry[0], entry[1]) : capitalize(humanize(value))
  }

  function quoted(items: readonly string[]) {
    return items.map((item) => (language === "fr" ? `« ${item} »` : `"${item}"`))
  }

  return { language, tx, joinList, list, countryName, formatAmount, label, quoted }
}

export type PolicyText = ReturnType<typeof createPolicyText>

export function humanize(value: string) {
  return value.replaceAll("_", " ").replaceAll(".", " ")
}

export function capitalize(value: string) {
  return value.length === 0 ? value : value[0].toUpperCase() + value.slice(1)
}

export function shortHash(hash: string) {
  return hash.slice(0, 12)
}

export function paragraph(text: string): PolicyBlock {
  return { kind: "paragraph", text }
}

export function facts(items: readonly (readonly [string, string])[]): PolicyBlock {
  return { kind: "facts", items: items.map(([label, value]) => ({ label, value })) }
}

export function table(header: readonly string[], rows: readonly (readonly string[])[]): PolicyBlock {
  return { kind: "table", header, rows }
}

export function rules(sectionNumber: number, items: readonly (string | null | false)[]): PolicyBlock {
  const present = items.filter((item): item is string => typeof item === "string" && item.length > 0)
  return { kind: "rules", items: present.map((text, index) => ({ id: `${sectionNumber}.${index + 1}`, text })) }
}

export function blockWords(block: PolicyBlock): string[] {
  if (block.kind === "paragraph") return [block.text]
  if (block.kind === "facts") return block.items.flatMap((item) => [item.label, item.value])
  if (block.kind === "rules") return block.items.map((item) => item.text)
  return [...block.header, ...block.rows.flat()]
}

export function countWords(texts: readonly string[]) {
  return texts.reduce((total, text) => total + (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0), 0)
}
