import "server-only"
import type { SearchRunRecord } from "@/modules/matching/@types"
import { getSearchService } from "@/modules/matching/server/matching"

export function runOpportunitySearch(runId: string): Promise<SearchRunRecord> {
  return getSearchService().runSearch(runId)
}

export function failInterruptedOpportunitySearch(runId: string): Promise<void> {
  return getSearchService().failInterruptedSearch(runId)
}

export function reapOpportunitySearches(): Promise<number> {
  return getSearchService().reap()
}

export function scheduleOpportunitySearches(userIds: readonly string[]) {
  return getSearchService().scheduleSearches(userIds)
}
