import { z } from "zod"
import type { SourceAdapter } from "@/modules/discovery/@types"
import { ADAPTER_VERSIONS, SOURCE_ORIGINS } from "@/modules/discovery/constants/sources"
import type { ExtractedListing } from "@/modules/opportunity-index/@types"

const optionalString = z.string().nullish()

const jobSchema = z.object({
  id: z.number().int(),
  title: optionalString,
  absolute_url: optionalString,
  updated_at: optionalString,
  first_published: optionalString,
  company_name: optionalString,
  content: optionalString,
  location: z.object({ name: optionalString }).nullish(),
  offices: z.array(z.object({ name: optionalString, location: optionalString })).nullish(),
  departments: z.array(z.object({ name: optionalString })).nullish(),
  metadata: z.unknown().optional(),
})

const boardSchema = z.object({ jobs: z.array(z.unknown()) })

type GreenhouseJob = z.infer<typeof jobSchema>

function boardUrl(token: string) {
  return `${SOURCE_ORIGINS.greenhouse.global}/v1/boards/${encodeURIComponent(token)}/jobs?content=true`
}

function metadataText(metadata: unknown, pattern: RegExp): string | null {
  if (!Array.isArray(metadata)) return null
  for (const entry of metadata) {
    if (typeof entry !== "object" || entry === null) continue
    const { name, value } = entry as { name?: unknown; value?: unknown }
    if (typeof name === "string" && pattern.test(name) && typeof value === "string") return value
  }
  return null
}

export function toGreenhouseListing(job: GreenhouseJob, organization: string, website: string | null): ExtractedListing | null {
  if (!job.title || !job.absolute_url) return null
  const labels = [job.location?.name, ...(job.offices ?? []).map((office) => office.location ?? office.name)].filter(
    (value): value is string => typeof value === "string" && value.trim() !== "",
  )
  return {
    listingKey: String(job.id),
    sourceUrl: job.absolute_url,
    applicationUrl: job.absolute_url,
    title: job.title,
    organization: job.company_name || organization,
    organizationWebsite: website,
    descriptionHtml: job.content ?? null,
    descriptionText: null,
    locations: [...new Set(labels)].map((label) => ({ label, city: null, region: null, countryText: null, countryCode: null })),
    workplaceText: metadataText(job.metadata, /workplace|remote|location type/i),
    remoteFlag: null,
    employmentText: metadataText(job.metadata, /employment|commitment|job type|contract/i),
    department: job.departments?.[0]?.name ?? null,
    compensation: null,
    publishedAt: job.first_published ?? null,
    updatedAt: job.updated_at ?? null,
    raw: {
      id: job.id,
      title: job.title,
      absolute_url: job.absolute_url,
      location: job.location ?? null,
      offices: job.offices ?? [],
      departments: job.departments ?? [],
      first_published: job.first_published ?? null,
      updated_at: job.updated_at ?? null,
    },
  }
}

export const greenhouseAdapter: SourceAdapter = {
  key: "greenhouse",
  version: ADAPTER_VERSIONS.greenhouse,
  async fetchBoard(source, http) {
    const result = await http.getJson(boardUrl(source.boardToken), SOURCE_ORIGINS.greenhouse.global)
    if (!result.ok) return { ok: false, outcome: result.outcome, requests: result.requests, bytes: result.bytes, retryAfterMs: result.retryAfterMs }
    const board = boardSchema.safeParse(result.body)
    if (!board.success) return { ok: false, outcome: "schema_drift", requests: result.requests, bytes: result.bytes, retryAfterMs: null }
    const listings: ExtractedListing[] = []
    let skipped = 0
    for (const entry of board.data.jobs) {
      const job = jobSchema.safeParse(entry)
      const listing = job.success ? toGreenhouseListing(job.data, source.organizationName, source.organizationWebsite) : null
      if (listing === null) skipped += 1
      else listings.push(listing)
    }
    return { ok: true, listings, complete: true, requests: result.requests, bytes: result.bytes, skipped }
  },
}
