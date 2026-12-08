import "server-only"
import { createHash } from "node:crypto"
import type { ProfileFacts } from "@/modules/professional-profile/@types"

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

export function computeProfileContentHash(facts: ProfileFacts): string {
  return createHash("sha256").update(JSON.stringify(canonical(facts)), "utf8").digest("hex")
}
