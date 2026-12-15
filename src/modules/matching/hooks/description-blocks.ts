export type DescriptionBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }

const BULLET_ONLY = /^[•·▪◦●\-*–]$/
const BULLET_PREFIX = /^(?:[•·▪◦●*–]|-(?=\s)|\d{1,2}[.)](?=\s))\s*/
const HEADING_MAX_LENGTH = 70
const SENTENCE_END = /[.!?;,]$/

function isHeading(line: string, next: string | undefined): boolean {
  if (next === undefined || line.length > HEADING_MAX_LENGTH) return false
  if (line.endsWith(":")) return true
  if (SENTENCE_END.test(line)) return false
  return /^[\p{Lu}\p{N}]/u.test(line) && line.split(/\s+/).length <= 8
}

function joinBulletMarkers(lines: readonly string[]): string[] {
  const joined: string[] = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const next = lines[index + 1]
    if (BULLET_ONLY.test(line) && next !== undefined && !BULLET_ONLY.test(next)) {
      joined.push(`• ${next}`)
      index += 1
    } else if (!BULLET_ONLY.test(line)) {
      joined.push(line)
    }
  }
  return joined
}

export function descriptionBlocksOf(description: string): DescriptionBlock[] {
  const lines = joinBulletMarkers(
    description
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  )
  const blocks: DescriptionBlock[] = []
  lines.forEach((line, index) => {
    const bullet = line.match(BULLET_PREFIX)
    if (bullet) {
      const item = line.slice(bullet[0].length).trim()
      if (!item) return
      const last = blocks.at(-1)
      if (last?.kind === "list") last.items.push(item)
      else blocks.push({ kind: "list", items: [item] })
      return
    }
    const text = line.replace(/:$/, "")
    blocks.push(isHeading(line, lines[index + 1]) ? { kind: "heading", text } : { kind: "paragraph", text: line })
  })
  return blocks
}
