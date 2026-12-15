import type { LinkRule, NormalizedListing } from "@/modules/opportunity-index/@types"
import { decideCanonical } from "@/modules/opportunity-index/server/canonicalize"
import type { OpportunityIndexStore } from "@/modules/opportunity-index/server/index-store"

export type MemoryOpportunity = {
  id: string
  sequence: number
  version: number
  status: "open" | "closed"
  facts: NormalizedListing
  factSourceRecordId: string
  lastObservedAt: Date
}

export type MemorySourceRecord = {
  id: string
  sourceId: string
  listingKey: string
  opportunityId: string
  status: "open" | "closed"
  contentHash: string
  linkRule: LinkRule
  lastObservedAt: Date
}

export type MemoryIndexStore = OpportunityIndexStore & {
  opportunities: Map<string, MemoryOpportunity>
  records: MemorySourceRecord[]
}

export function createMemoryIndexStore(): MemoryIndexStore {
  const opportunities = new Map<string, MemoryOpportunity>()
  const records: MemorySourceRecord[] = []
  let sequence = 0
  let recordSequence = 0

  return {
    opportunities,
    records,

    async findSourceRecords(sourceId, listingKeys) {
      return records
        .filter((record) => record.sourceId === sourceId && listingKeys.includes(record.listingKey))
        .map(({ id, listingKey, opportunityId, contentHash, status }) => ({ id, listingKey, opportunityId, contentHash, status }))
    },

    async touchObserved({ records: touched, observedAt }) {
      for (const record of touched) {
        const stored = records.find((candidate) => candidate.id === record.id)
        if (stored) stored.lastObservedAt = observedAt
        const opportunity = opportunities.get(record.opportunityId)
        if (opportunity && opportunity.lastObservedAt < observedAt) opportunity.lastObservedAt = observedAt
      }
    },

    async ingestListing({ sourceId, listing, observedAt }) {
      const existing = records.find((record) => record.sourceId === sourceId && record.listingKey === listing.listingKey)
      const candidates = [...opportunities.values()]
        .filter(
          (opportunity) =>
            opportunity.facts.canonicalUrl === listing.canonicalUrl ||
            opportunity.facts.applicationUrl === listing.applicationUrl ||
            opportunity.facts.canonicalUrl === listing.applicationUrl ||
            (opportunity.facts.organizationKey === listing.organizationKey &&
              (opportunity.facts.identityKey === listing.identityKey ||
                (listing.descriptionFingerprint !== null && opportunity.facts.descriptionFingerprint === listing.descriptionFingerprint))),
        )
        .map((opportunity) => ({
          opportunityId: opportunity.id,
          sequence: opportunity.sequence,
          canonicalUrl: opportunity.facts.canonicalUrl,
          applicationUrl: opportunity.facts.applicationUrl,
          organizationKey: opportunity.facts.organizationKey,
          titleKey: opportunity.facts.titleKey,
          countryCodes: opportunity.facts.countryCodes,
          identityKey: opportunity.facts.identityKey,
          descriptionFingerprint: opportunity.facts.descriptionFingerprint,
          sourceIds: [...new Set(records.filter((record) => record.opportunityId === opportunity.id).map((record) => record.sourceId))],
        }))
      const decision = decideCanonical({ sourceId, listing, existingOpportunityId: existing?.opportunityId ?? null, candidates })
      const recordId = existing?.id ?? `record-${(recordSequence += 1)}`
      let createdOpportunity = false
      let reopened = false
      let factsChanged = false
      let opportunityId: string
      if (decision.kind === "create") {
        sequence += 1
        opportunityId = `opportunity-${sequence}`
        opportunities.set(opportunityId, {
          id: opportunityId,
          sequence,
          version: 1,
          status: "open",
          facts: listing,
          factSourceRecordId: recordId,
          lastObservedAt: observedAt,
        })
        createdOpportunity = true
        factsChanged = true
      } else {
        opportunityId = decision.opportunityId
        const current = opportunities.get(opportunityId) as MemoryOpportunity
        const providesFacts = current.factSourceRecordId === recordId || listing.confidence > current.facts.confidence
        factsChanged = providesFacts && current.facts.contentHash !== listing.contentHash
        reopened = current.status === "closed"
        if (providesFacts) {
          current.facts = listing
          current.factSourceRecordId = recordId
        }
        if (factsChanged || reopened) current.version += 1
        current.status = "open"
        if (current.lastObservedAt < observedAt) current.lastObservedAt = observedAt
      }
      if (existing) {
        Object.assign(existing, { status: "open", contentHash: listing.contentHash, lastObservedAt: observedAt })
      } else {
        records.push({
          id: recordId,
          sourceId,
          listingKey: listing.listingKey,
          opportunityId,
          status: "open",
          contentHash: listing.contentHash,
          linkRule: decision.rule,
          lastObservedAt: observedAt,
        })
      }
      return { opportunityId, rule: decision.rule, createdOpportunity, reopened, factsChanged }
    },

    async closeMissing({ sourceId, seenListingKeys }) {
      const closed = records.filter((record) => record.sourceId === sourceId && record.status === "open" && !seenListingKeys.includes(record.listingKey))
      for (const record of closed) record.status = "closed"
      let closedOpportunities = 0
      for (const opportunityId of new Set(closed.map((record) => record.opportunityId))) {
        const stillOpen = records.some((record) => record.opportunityId === opportunityId && record.status === "open")
        const opportunity = opportunities.get(opportunityId)
        if (!stillOpen && opportunity && opportunity.status === "open") {
          opportunity.status = "closed"
          opportunity.version += 1
          closedOpportunities += 1
        }
      }
      return { closedRecords: closed.length, closedOpportunities }
    },

    async countOpenRecords(sourceId) {
      return records.filter((record) => record.sourceId === sourceId && record.status === "open").length
    },
  }
}
