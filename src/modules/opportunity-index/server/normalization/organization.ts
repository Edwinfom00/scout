import { collapseWhitespace, foldKey } from "@/modules/opportunity-index/server/normalization/text"

const LEGAL_SUFFIXES = new Set(
  [
    "inc",
    "llc",
    "ltd",
    "limited",
    "corp",
    "corporation",
    "co",
    "company",
    "gmbh",
    "ag",
    "sa",
    "sas",
    "sarl",
    "sasu",
    "bv",
    "nv",
    "ab",
    "oy",
    "as",
    "aps",
    "plc",
    "pty",
    "pte",
    "srl",
    "spa",
    "kk",
    "kft",
    "se",
  ].map(foldKey),
)

const TRAILING_DESCRIPTORS = /(?:\s*[-–—|(]\s*(?:careers?|jobs?|hiring|job board|talent|recruiting)\s*\)?|\s+(?:careers?|jobs|hiring))\s*$/i

export function cleanOrganizationName(raw: string): string {
  let value = collapseWhitespace(raw)
  let previous: string
  do {
    previous = value
    value = value.replace(TRAILING_DESCRIPTORS, "").trimEnd()
  } while (value !== previous)
  return collapseWhitespace(value.replace(/[,;:\-–—/]+$/, "")) || collapseWhitespace(raw)
}

export function organizationKey(raw: string): string {
  const tokens = foldKey(cleanOrganizationName(raw)).split(" ").filter(Boolean)
  while (tokens.length > 1 && LEGAL_SUFFIXES.has(tokens[tokens.length - 1])) tokens.pop()
  if (tokens.length > 1 && tokens[0] === "the") tokens.shift()
  return tokens.join("")
}
