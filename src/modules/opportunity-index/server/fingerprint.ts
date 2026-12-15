import { createHash } from "node:crypto"
import type { NormalizedListing, OpportunityPlace } from "@/modules/opportunity-index/@types"
import { tokenize } from "@/modules/opportunity-index/server/normalization/text"

const MINIMUM_FINGERPRINT_TOKENS = 30

const FINGERPRINT_TOKENS = 400

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex")
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value ?? null)
  if (value instanceof Date) return JSON.stringify(value.toISOString())
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
  return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`).join(",")}}`
}

export function stableHash(value: unknown): string {
  return sha256(stableStringify(value))
}

export function descriptionFingerprint(text: string | null): string | null {
  if (!text) return null
  const tokens = tokenize(text).filter((token) => token.length > 3)
  if (tokens.length < MINIMUM_FINGERPRINT_TOKENS) return null
  return sha256(tokens.slice(0, FINGERPRINT_TOKENS).join(" "))
}

export function placeSignature(places: readonly OpportunityPlace[], remoteCountries: readonly string[], remote: boolean): string {
  const physical = places
    .map((place) => place.placeId ?? (place.countryCode ? `country:${place.countryCode}` : `label:${place.label.toLowerCase()}`))
    .sort()
  const remoteSignature = remote ? [`remote:${[...remoteCountries].sort().join("+") || "any"}`] : []
  return [...new Set([...physical, ...remoteSignature])].join("|") || "unspecified"
}

export function identityKey(input: {
  organizationKey: string
  titleKey: string
  places: readonly OpportunityPlace[]
  remoteEligibleCountries: readonly string[]
  remote: boolean
}): string {
  return sha256([input.organizationKey, input.titleKey, placeSignature(input.places, input.remoteEligibleCountries, input.remote)].join("::"))
}

type ContentFields = Omit<
  NormalizedListing,
  "contentHash" | "identityKey" | "descriptionFingerprint" | "normalizationVersion" | "listingKey" | "sourceUrl" | "fieldEvidence" | "confidence"
>

export function contentHash(fields: ContentFields): string {
  return stableHash(fields)
}
