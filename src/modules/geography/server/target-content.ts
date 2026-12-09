import "server-only"
import { createHash } from "node:crypto"
import type { GeographicTargetContent } from "@/modules/geography/@types"

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical((value as Record<string, unknown>)[key])]),
    )
  }
  return value
}

export function computeGeographicTargetHash(target: GeographicTargetContent, placeDataVersion: string): string {
  return createHash("sha256")
    .update(JSON.stringify(canonical({ placeDataVersion, target })), "utf8")
    .digest("hex")
}
