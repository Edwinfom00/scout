import "server-only"
import type { CvLinkItem } from "@/modules/professional-profile/@types"
import { LINK_KINDS, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import {
  linkKindOf,
  normalizeProfileUrl,
  urlComparisonKey,
} from "@/modules/professional-profile/validators/profile-links"

export type RedactedCv = {
  text: string
  urls: ReadonlyMap<string, string>
  headerUrls: ReadonlySet<string>
}

const HEADER_CHARS = 800

const EMAIL_PATTERN = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>()"']+|\b(?:linkedin|github|gitlab)\.com\/[^\s<>()"']+/giu

const PHONE_CANDIDATE = /\+?\(?\d[\d\s().\-/]{6,}\d/gu

const PHONE_DIGITS = { min: 9, max: 15 }

const DATE_RANGE = /^\(?\d{1,2}[./-]?\d{0,4}\)?\s*[-–/]\s*\(?\d{1,2}[./-]?\d{0,4}\)?$|^\d{4}\s*[-–]\s*\d{4}$/u

function isPhoneNumber(candidate: string) {
  const digits = candidate.replace(/\D/gu, "").length
  if (digits < PHONE_DIGITS.min || digits > PHONE_DIGITS.max) return false
  if (DATE_RANGE.test(candidate.trim())) return false
  return candidate.trim().startsWith("+") || /\d{2}[\s.-]\d{2}[\s.-]\d{2}/u.test(candidate) || /^\(?0/u.test(candidate.trim())
}

export function redactCvText(text: string): RedactedCv {
  const urls = new Map<string, string>()
  const headerUrls = new Set<string>()
  const placeholderFor = new Map<string, string>()

  const withoutUrls = text.replace(URL_PATTERN, (match, offset: number) => {
    const url = normalizeProfileUrl(match)
    if (url === null) return "[link]"
    const key = urlComparisonKey(url)
    if (offset < HEADER_CHARS) headerUrls.add(key)
    const existing = placeholderFor.get(key)
    if (existing !== undefined) return existing
    const placeholder = `[link-${urls.size + 1}]`
    urls.set(placeholder, url)
    placeholderFor.set(key, placeholder)
    return placeholder
  })

  const redacted = withoutUrls
    .replace(EMAIL_PATTERN, "[email]")
    .replace(PHONE_CANDIDATE, (match) => (isPhoneNumber(match) ? "[phone]" : match))

  return { text: redacted, urls, headerUrls }
}

export function resolveUrlPlaceholder(value: string | null, urls: ReadonlyMap<string, string>) {
  const placeholder = (value ?? "").trim().match(/^\[link-\d+\]$/u)?.[0]
  return placeholder === undefined ? "" : (urls.get(placeholder) ?? "")
}

export function profileLinksFrom(linkTargets: readonly string[], { urls, headerUrls }: RedactedCv): CvLinkItem[] {
  const seen = new Set<string>()
  const links: CvLinkItem[] = []
  for (const candidate of [...linkTargets, ...urls.values()]) {
    const url = normalizeProfileUrl(candidate)
    if (url === null || url.length > PROFILE_LIMITS.url) continue
    const key = urlComparisonKey(url)
    const kind = linkKindOf(url)
    if (seen.has(key) || (kind === "website" && !headerUrls.has(key))) continue
    seen.add(key)
    links.push({ kind, url })
  }
  return links
    .sort((a, b) => LINK_KINDS.indexOf(a.kind) - LINK_KINDS.indexOf(b.kind))
    .slice(0, PROFILE_LIMITS.links)
}
