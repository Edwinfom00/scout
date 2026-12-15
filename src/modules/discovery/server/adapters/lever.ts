import { z } from "zod"
import type { SourceAdapter } from "@/modules/discovery/@types"
import { ADAPTER_VERSIONS, SOURCE_ORIGINS } from "@/modules/discovery/constants/sources"
import type { ExtractedListing } from "@/modules/opportunity-index/@types"

const optionalString = z.string().nullish()

const postingSchema = z.object({
  id: z.string().min(1),
  text: optionalString,
  hostedUrl: optionalString,
  applyUrl: optionalString,
  createdAt: z.number().nullish(),
  country: optionalString,
  workplaceType: optionalString,
  description: optionalString,
  descriptionPlain: optionalString,
  additional: optionalString,
  additionalPlain: optionalString,
  lists: z.array(z.object({ text: optionalString, content: optionalString })).nullish(),
  salaryRange: z
    .object({ min: z.number().nullish(), max: z.number().nullish(), currency: optionalString, interval: optionalString })
    .nullish(),
  categories: z
    .object({
      commitment: optionalString,
      department: optionalString,
      location: optionalString,
      team: optionalString,
      allLocations: z.array(z.string()).nullish(),
    })
    .nullish(),
})

type LeverPosting = z.infer<typeof postingSchema>

function boardUrl(origin: string, token: string) {
  return `${origin}/v0/postings/${encodeURIComponent(token)}?mode=json`
}

function descriptionHtml(posting: LeverPosting) {
  const lists = (posting.lists ?? []).map((list) => `<h3>${list.text ?? ""}</h3><ul>${list.content ?? ""}</ul>`).join("")
  const html = [posting.description, lists, posting.additional].filter(Boolean).join("")
  return html === "" ? null : html
}

export function toLeverListing(posting: LeverPosting, organization: string, website: string | null): ExtractedListing | null {
  const url = posting.hostedUrl ?? posting.applyUrl
  if (!posting.text || !url) return null
  const labels = posting.categories?.allLocations?.length
    ? posting.categories.allLocations
    : posting.categories?.location
      ? [posting.categories.location]
      : []
  const country = posting.country && /^[A-Za-z]{2}$/.test(posting.country) ? posting.country.toUpperCase() : null
  const salary = posting.salaryRange
  return {
    listingKey: posting.id,
    sourceUrl: url,
    applicationUrl: posting.applyUrl ?? url,
    title: posting.text,
    organization,
    organizationWebsite: website,
    descriptionHtml: descriptionHtml(posting),
    descriptionText: null,
    locations: labels.map((label) => ({
      label,
      city: null,
      region: null,
      countryText: null,
      countryCode: labels.length === 1 && !/remote/i.test(label) ? country : null,
    })),
    workplaceText: posting.workplaceType && posting.workplaceType !== "unspecified" ? posting.workplaceType : null,
    remoteFlag: null,
    employmentText: posting.categories?.commitment ?? null,
    department: posting.categories?.department ?? posting.categories?.team ?? null,
    compensation: salary
      ? { minimum: salary.min ?? null, maximum: salary.max ?? null, currency: salary.currency ?? null, period: salary.interval ?? null, summary: null }
      : null,
    publishedAt: posting.createdAt ? String(posting.createdAt) : null,
    updatedAt: null,
    raw: {
      id: posting.id,
      text: posting.text,
      hostedUrl: posting.hostedUrl ?? null,
      applyUrl: posting.applyUrl ?? null,
      country: posting.country ?? null,
      workplaceType: posting.workplaceType ?? null,
      categories: posting.categories ?? null,
      salaryRange: posting.salaryRange ?? null,
      createdAt: posting.createdAt ?? null,
    },
  }
}

export const leverAdapter: SourceAdapter = {
  key: "lever",
  version: ADAPTER_VERSIONS.lever,
  async fetchBoard(source, http) {
    const origin = SOURCE_ORIGINS.lever[source.instance]
    const result = await http.getJson(boardUrl(origin, source.boardToken), origin)
    if (!result.ok) return { ok: false, outcome: result.outcome, requests: result.requests, bytes: result.bytes, retryAfterMs: result.retryAfterMs }
    if (!Array.isArray(result.body)) return { ok: false, outcome: "schema_drift", requests: result.requests, bytes: result.bytes, retryAfterMs: null }
    const listings: ExtractedListing[] = []
    let skipped = 0
    for (const entry of result.body) {
      const posting = postingSchema.safeParse(entry)
      const listing = posting.success ? toLeverListing(posting.data, source.organizationName, source.organizationWebsite) : null
      if (listing === null) skipped += 1
      else listings.push(listing)
    }
    return { ok: true, listings, complete: true, requests: result.requests, bytes: result.bytes, skipped }
  },
}
