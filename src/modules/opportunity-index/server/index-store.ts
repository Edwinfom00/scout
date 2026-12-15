import type { LinkRule, NormalizedListing } from "@/modules/opportunity-index/@types"

export type ExistingSourceRecord = {
  id: string
  listingKey: string
  opportunityId: string
  contentHash: string
  status: "open" | "closed"
}

export type IngestListingInput = {
  sourceId: string
  syncRunId: string
  listing: NormalizedListing
  raw: Readonly<Record<string, unknown>>
  observedAt: Date
}

export type IngestListingOutcome = {
  opportunityId: string
  rule: LinkRule
  createdOpportunity: boolean
  reopened: boolean
  factsChanged: boolean
}

export type TouchObservedInput = {
  sourceId: string
  syncRunId: string
  records: readonly ExistingSourceRecord[]
  observedAt: Date
}

export type CloseMissingInput = {
  sourceId: string
  seenListingKeys: readonly string[]
  observedAt: Date
}

export type OpportunityIndexStore = {
  findSourceRecords(sourceId: string, listingKeys: readonly string[]): Promise<ExistingSourceRecord[]>
  touchObserved(input: TouchObservedInput): Promise<void>
  ingestListing(input: IngestListingInput): Promise<IngestListingOutcome>
  closeMissing(input: CloseMissingInput): Promise<{ closedRecords: number; closedOpportunities: number }>
  countOpenRecords(sourceId: string): Promise<number>
}
