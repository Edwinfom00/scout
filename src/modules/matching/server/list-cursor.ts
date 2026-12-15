export type ListCursor = { value: number; opportunityId: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function encodeCursor(cursor: ListCursor): string {
  return Buffer.from(JSON.stringify([cursor.value, cursor.opportunityId])).toString("base64url")
}

export function decodeCursor(raw: string | null): ListCursor | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"))
    if (!Array.isArray(parsed) || parsed.length !== 2) return null
    const [value, opportunityId] = parsed
    if (typeof value !== "number" || !Number.isFinite(value) || typeof opportunityId !== "string" || !UUID.test(opportunityId)) return null
    return { value, opportunityId }
  } catch {
    return null
  }
}
