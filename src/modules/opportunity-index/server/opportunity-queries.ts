import "server-only"
import type { IndexStatistics, PublishedOpportunity, PublishedPage, PublishedSearch } from "@/modules/opportunity-index/@types"
import { getOpportunityReads } from "@/modules/opportunity-index/server/opportunity-index"
import type { CandidateQuery } from "@/modules/opportunity-index/server/opportunity-repository"

export type { CandidateQuery }

export function getPublishedOpportunity(opportunityId: string, now = new Date()): Promise<PublishedOpportunity | null> {
  return getOpportunityReads().get(opportunityId, now)
}

export function getPublishedOpportunities(opportunityIds: readonly string[], now = new Date()): Promise<PublishedOpportunity[]> {
  return getOpportunityReads().getMany(opportunityIds, now)
}

export function searchPublishedOpportunities(criteria: PublishedSearch, now = new Date()): Promise<PublishedPage> {
  return getOpportunityReads().search(criteria, now)
}

export function listMatchingCandidates(query: CandidateQuery, now = new Date()): Promise<PublishedPage> {
  return getOpportunityReads().candidates(query, now)
}

export function getIndexStatistics(now = new Date()): Promise<IndexStatistics> {
  return getOpportunityReads().statistics(now)
}
