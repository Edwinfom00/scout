import type {
  IngestBatch,
  IngestCounters,
  IngestResult,
  ListingRejection,
  NormalizedListing,
  PlaceResolver,
} from "@/modules/opportunity-index/@types"
import { OPPORTUNITY_LIMITS } from "@/modules/opportunity-index/constants/opportunity"
import type { ExistingSourceRecord, OpportunityIndexStore } from "@/modules/opportunity-index/server/index-store"
import { normalizeListing } from "@/modules/opportunity-index/server/normalize-listing"

export type IngestServiceOptions = {
  store: OpportunityIndexStore
  resolver: PlaceResolver
}

function emptyCounters(received: number): IngestCounters {
  return { received, created: 0, linked: 0, changed: 0, unchanged: 0, closed: 0, reopened: 0, rejected: 0 }
}

function boundedRaw(raw: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  const serialized = JSON.stringify(raw)
  if (serialized.length <= OPPORTUNITY_LIMITS.rawPayloadBytes) return raw
  return { truncated: true, bytes: serialized.length }
}

export function createIngestService({ store, resolver }: IngestServiceOptions) {
  async function ingest(batch: IngestBatch): Promise<IngestResult> {
    const counters = emptyCounters(batch.listings.length)
    const rejections: ListingRejection[] = []
    const normalized: { listing: NormalizedListing; raw: Readonly<Record<string, unknown>> }[] = []
    const seen = new Set<string>()
    const present = new Set<string>()

    for (const extracted of batch.listings) {
      const result = await normalizeListing(extracted, resolver, batch.observedAt)
      if (!result.ok) {
        rejections.push(result.rejection)
        if (result.rejection.listingKey !== null) present.add(result.rejection.listingKey)
        continue
      }
      present.add(result.listing.listingKey)
      if (seen.has(result.listing.listingKey)) continue
      seen.add(result.listing.listingKey)
      normalized.push({ listing: result.listing, raw: boundedRaw(extracted.raw) })
    }
    counters.rejected = rejections.length

    const existing = new Map<string, ExistingSourceRecord>()
    for (const record of await store.findSourceRecords(batch.sourceId, [...seen])) existing.set(record.listingKey, record)

    const unchanged: ExistingSourceRecord[] = []
    const pending: typeof normalized = []
    for (const entry of normalized) {
      const record = existing.get(entry.listing.listingKey)
      if (record !== undefined && record.status === "open" && record.contentHash === entry.listing.contentHash) unchanged.push(record)
      else pending.push(entry)
    }

    await store.touchObserved({ sourceId: batch.sourceId, syncRunId: batch.syncRunId, records: unchanged, observedAt: batch.observedAt })
    counters.unchanged = unchanged.length

    for (const entry of pending) {
      const outcome = await store.ingestListing({
        sourceId: batch.sourceId,
        syncRunId: batch.syncRunId,
        listing: entry.listing,
        raw: entry.raw,
        observedAt: batch.observedAt,
      })
      if (outcome.createdOpportunity) counters.created += 1
      else if (existing.has(entry.listing.listingKey)) counters.changed += 1
      else counters.linked += 1
      if (outcome.reopened) counters.reopened += 1
    }

    let closureSkipped = !batch.complete
    if (batch.complete) {
      const openBefore = await store.countOpenRecords(batch.sourceId)
      const suspicious = present.size === 0 && openBefore > 0
      if (suspicious) closureSkipped = true
      else counters.closed = (await store.closeMissing({ sourceId: batch.sourceId, seenListingKeys: [...present], observedAt: batch.observedAt })).closedRecords
    }

    return { counters, rejections, closureSkipped }
  }

  return { ingest }
}

export type IngestService = ReturnType<typeof createIngestService>
