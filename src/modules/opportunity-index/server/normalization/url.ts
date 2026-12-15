import { OPPORTUNITY_LIMITS } from "@/modules/opportunity-index/constants/opportunity"

const TRACKING_PARAMETERS = [
  /^utm_/i,
  /^gclid$/i,
  /^fbclid$/i,
  /^mc_/i,
  /^ref$/i,
  /^referrer$/i,
  /^source$/i,
  /^src$/i,
  /^trk$/i,
  /^lever-source/i,
  /^lever-origin$/i,
  /^gh_src$/i,
  /^_ga$/i,
]

export function canonicalizeUrl(input: string | null | undefined): string | null {
  const trimmed = input?.trim()
  if (!trimmed) return null
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null
  if (url.username || url.password) return null

  url.protocol = "https:"
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, "")
  url.hash = ""
  if (url.port === "443" || url.port === "80") url.port = ""

  const kept = [...url.searchParams.entries()]
    .filter(([key]) => !TRACKING_PARAMETERS.some((pattern) => pattern.test(key)))
    .sort(([a], [b]) => a.localeCompare(b))
  url.search = ""
  for (const [key, value] of kept) url.searchParams.append(key, value)

  const path = url.pathname.replace(/\/(index|default)\.(html?|php|aspx)$/i, "/")
  url.pathname = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path || "/"

  const result = url.toString()
  return result.length > OPPORTUNITY_LIMITS.url ? null : result
}

export function websiteOrigin(input: string | null | undefined): string | null {
  const canonical = canonicalizeUrl(input)
  if (canonical === null) return null
  return new URL(canonical).origin
}
