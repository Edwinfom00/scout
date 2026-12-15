import { OPPORTUNITY_LIMITS } from "@/modules/opportunity-index/constants/opportunity"
import { foldKey } from "@/modules/opportunity-index/server/normalization/text"

export type DescriptionSections = {
  responsibilities: string[]
  requirements: string[]
  preferred: string[]
}

type SectionKind = keyof DescriptionSections | "other"

const HEADINGS: ReadonlyArray<readonly [Exclude<SectionKind, "other">, RegExp]> = [
  ["preferred", /^(nice to have|bonus( points)?|preferred( qualifications| skills)?|pluses?|it s a plus|ideally|atouts?|un plus)\b/],
  ["requirements", /^(requirements?|qualifications?|what you (will )?bring|what we re looking for|what we are looking for|who you are|about you|must have|you have|you ll have|skills|profil recherche|votre profil|anforderungen|dein profil|ihr profil)\b/],
  ["responsibilities", /^(responsibilities|what you ll do|what you will do|the role|your role|in this role|your mission|missions?|vos missions|aufgaben|deine aufgaben|ihre aufgaben|day to day)\b/],
]

const OTHER_HEADING = /^(about (us|the company|the team)|benefits|perks|what we offer|why join|compensation|salary|equal opportunity|our values|avantages|wir bieten)\b/

function headingKind(line: string): SectionKind | null {
  if (line.length > 80 || line.startsWith("•")) return null
  const key = foldKey(line)
  for (const [kind, pattern] of HEADINGS) if (pattern.test(key)) return kind
  if (OTHER_HEADING.test(key)) return "other"
  return null
}

export function extractSections(text: string | null): DescriptionSections {
  const sections: DescriptionSections = { responsibilities: [], requirements: [], preferred: [] }
  if (!text) return sections
  let current: SectionKind = "other"
  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim()
    if (line === "") continue
    const kind = headingKind(line.replace(/:$/, ""))
    if (kind !== null) {
      current = kind
      continue
    }
    if (current === "other" || !line.startsWith("•")) continue
    const item = line.replace(/^•\s*/, "").slice(0, OPPORTUNITY_LIMITS.sectionItem)
    const target = sections[current]
    if (item.length > 2 && target.length < OPPORTUNITY_LIMITS.sectionItems) target.push(item)
  }
  return sections
}
