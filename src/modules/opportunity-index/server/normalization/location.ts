import type { ExtractedLocation } from "@/modules/opportunity-index/@types"
import { collapseWhitespace, foldKey } from "@/modules/opportunity-index/server/normalization/text"

const PART_SEPARATORS = /\s*(?:;|\||\s\/\s|\bor\b|\bou\b)\s*/i

const REMOTE_WORDS = /\b(remote|remotely|anywhere|work from home|wfh|teletravail|télétravail|distributed|fully remote)\b/i

const REMOTE_NOISE = /\b(remote|remotely|fully|first|friendly|based|only|work from home|wfh|teletravail|télétravail|distributed|anywhere in( the)?|anywhere|in|from|within)\b/gi

const WORLDWIDE = /^(worldwide|global|anywhere|international)$/i

export const US_STATE_CODES = new Set([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY", "DC",
])

export type LocationPart =
  | { kind: "remote"; countryText: string | null; worldwide: boolean; label: string }
  | { kind: "physical"; location: ExtractedLocation }

function emptyLocation(label: string): ExtractedLocation {
  return { label, city: null, region: null, countryText: null, countryCode: null }
}

export function splitLocationLabel(label: string): string[] {
  return collapseWhitespace(label)
    .split(PART_SEPARATORS)
    .map((part) => part.replace(/^[\s,()\-–—]+|[\s,()\-–—]+$/g, "").trim())
    .filter((part) => part.length > 0)
}

export function parsePhysicalLocation(label: string): ExtractedLocation {
  const segments = label
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean)
  const location = emptyLocation(label)
  if (segments.length === 0) return location
  if (segments.length === 1) {
    location.city = segments[0]
    location.countryText = segments[0]
    return location
  }
  const last = segments[segments.length - 1]
  if (US_STATE_CODES.has(last.toUpperCase()) && last.length === 2) {
    location.city = segments[0]
    location.region = last.toUpperCase()
    location.countryText = "US"
    return location
  }
  location.city = segments[0]
  location.countryText = last
  if (segments.length >= 3) location.region = segments[segments.length - 2]
  return location
}

const ARRANGEMENT_PREFIX = /^(?:hybrid|on-?site|in[- ]office|office[- ]based)\s*(?:[-–—:|,]\s*|\s+(?=\p{Lu}))/iu

const ARRANGEMENT_SUFFIX = /\s*(?:[-–—|,]\s*|\(\s*)(?:hybrid|on-?site|in[- ]office)\s*\)?\s*$/i

export function stripArrangementWords(label: string): string {
  return label.replace(ARRANGEMENT_PREFIX, "").replace(ARRANGEMENT_SUFFIX, "").trim() || label
}

export function parseLocationPart(part: string): LocationPart {
  if (REMOTE_WORDS.test(part)) {
    const rest = collapseWhitespace(part.replace(REMOTE_NOISE, " ").replace(/[()\-–—:,]/g, " "))
    return {
      kind: "remote",
      countryText: rest === "" || WORLDWIDE.test(rest) ? null : rest,
      worldwide: rest !== "" && WORLDWIDE.test(rest),
      label: part,
    }
  }
  return { kind: "physical", location: { ...parsePhysicalLocation(stripArrangementWords(part)), label: part } }
}

export function parseLocationLabels(labels: readonly string[]): LocationPart[] {
  const seen = new Set<string>()
  const parts: LocationPart[] = []
  for (const label of labels) {
    for (const piece of splitLocationLabel(label)) {
      const key = foldKey(piece)
      if (key === "" || seen.has(key)) continue
      seen.add(key)
      parts.push(parseLocationPart(piece))
    }
  }
  return parts
}
