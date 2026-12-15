import { z } from "zod"
import type { SourceAdapter } from "@/modules/discovery/@types"
import { ADAPTER_VERSIONS, SOURCE_ORIGINS } from "@/modules/discovery/constants/sources"
import type { ExtractedListing, ExtractedLocation } from "@/modules/opportunity-index/@types"

const optionalString = z.string().nullish()

const addressSchema = z
  .object({ addressLocality: optionalString, addressRegion: optionalString, addressCountry: optionalString })
  .nullish()

const componentSchema = z.object({
  compensationType: optionalString,
  interval: optionalString,
  currencyCode: optionalString,
  minValue: z.number().nullish(),
  maxValue: z.number().nullish(),
})

const jobSchema = z.object({
  id: optionalString,
  title: optionalString,
  location: optionalString,
  secondaryLocations: z.array(z.object({ location: optionalString, address: addressSchema })).nullish(),
  department: optionalString,
  team: optionalString,
  isListed: z.boolean().nullish(),
  isRemote: z.boolean().nullish(),
  workplaceType: optionalString,
  descriptionHtml: optionalString,
  descriptionPlain: optionalString,
  publishedAt: optionalString,
  employmentType: optionalString,
  address: z.object({ postalAddress: addressSchema }).nullish(),
  jobUrl: optionalString,
  applyUrl: optionalString,
  compensation: z
    .object({
      scrapeableCompensationSalarySummary: optionalString,
      compensationTierSummary: optionalString,
      summaryComponents: z.array(componentSchema).nullish(),
    })
    .nullish(),
})

const boardSchema = z.object({ jobs: z.array(z.unknown()) })

type AshbyJob = z.infer<typeof jobSchema>

type Address = z.infer<typeof addressSchema>

const EMPLOYMENT_LABELS: Readonly<Record<string, string>> = {
  FullTime: "full-time",
  PartTime: "part-time",
  Intern: "internship",
  Contract: "contract",
  Temporary: "temporary",
}

function boardUrl(token: string) {
  return `${SOURCE_ORIGINS.ashby.global}/posting-api/job-board/${encodeURIComponent(token)}?includeCompensation=true`
}

function toLocation(label: string | null | undefined, address: Address): ExtractedLocation | null {
  const text = label?.trim() || [address?.addressLocality, address?.addressRegion, address?.addressCountry].filter(Boolean).join(", ")
  if (!text) return null
  if (/remote/i.test(text) || !address) return { label: text, city: null, region: null, countryText: null, countryCode: null }
  return {
    label: text,
    city: address.addressLocality ?? null,
    region: address.addressRegion ?? null,
    countryText: address.addressCountry ?? null,
    countryCode: null,
  }
}

function listingKey(job: AshbyJob) {
  if (job.id) return job.id
  const match = job.jobUrl?.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)
  return match?.[1] ?? null
}

export function toAshbyListing(job: AshbyJob, organization: string, website: string | null): ExtractedListing | null {
  const key = listingKey(job)
  if (!job.title || !job.jobUrl || key === null || job.isListed === false) return null
  const locations = [
    toLocation(job.location, job.address?.postalAddress ?? null),
    ...(job.secondaryLocations ?? []).map((entry) => toLocation(entry.location, entry.address ?? null)),
  ].filter((location): location is ExtractedLocation => location !== null)
  const salary = job.compensation?.summaryComponents?.find(
    (component) => component.compensationType === "Salary" && (component.minValue != null || component.maxValue != null),
  )
  return {
    listingKey: key,
    sourceUrl: job.jobUrl,
    applicationUrl: job.applyUrl ?? job.jobUrl,
    title: job.title,
    organization,
    organizationWebsite: website,
    descriptionHtml: job.descriptionHtml ?? null,
    descriptionText: job.descriptionHtml ? null : (job.descriptionPlain ?? null),
    locations,
    workplaceText: job.workplaceType ?? null,
    remoteFlag: job.isRemote ?? null,
    employmentText: job.employmentType ? (EMPLOYMENT_LABELS[job.employmentType] ?? job.employmentType) : null,
    department: job.department ?? job.team ?? null,
    compensation:
      salary || job.compensation?.scrapeableCompensationSalarySummary
        ? {
            minimum: salary?.minValue ?? null,
            maximum: salary?.maxValue ?? null,
            currency: salary?.currencyCode ?? null,
            period: salary?.interval ?? null,
            summary: job.compensation?.scrapeableCompensationSalarySummary ?? null,
          }
        : null,
    publishedAt: job.publishedAt ?? null,
    updatedAt: null,
    raw: {
      id: key,
      title: job.title,
      location: job.location ?? null,
      secondaryLocations: job.secondaryLocations ?? [],
      workplaceType: job.workplaceType ?? null,
      employmentType: job.employmentType ?? null,
      jobUrl: job.jobUrl,
      applyUrl: job.applyUrl ?? null,
      publishedAt: job.publishedAt ?? null,
      compensation: job.compensation?.summaryComponents ?? null,
    },
  }
}

export const ashbyAdapter: SourceAdapter = {
  key: "ashby",
  version: ADAPTER_VERSIONS.ashby,
  async fetchBoard(source, http) {
    const result = await http.getJson(boardUrl(source.boardToken), SOURCE_ORIGINS.ashby.global)
    if (!result.ok) return { ok: false, outcome: result.outcome, requests: result.requests, bytes: result.bytes, retryAfterMs: result.retryAfterMs }
    const board = boardSchema.safeParse(result.body)
    if (!board.success) return { ok: false, outcome: "schema_drift", requests: result.requests, bytes: result.bytes, retryAfterMs: null }
    const listings: ExtractedListing[] = []
    let skipped = 0
    for (const entry of board.data.jobs) {
      const job = jobSchema.safeParse(entry)
      const listing = job.success ? toAshbyListing(job.data, source.organizationName, source.organizationWebsite) : null
      if (listing === null) skipped += 1
      else listings.push(listing)
    }
    return { ok: true, listings, complete: true, requests: result.requests, bytes: result.bytes, skipped }
  },
}
