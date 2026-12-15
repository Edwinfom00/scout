"use client"

import { useState, useTransition } from "react"
import type { MatchingError, OpportunityCard, OpportunityFeedFilters, OpportunityPage } from "@/modules/matching/@types"
import { OPPORTUNITY_LIST_LIMITS } from "@/modules/matching/constants/matching"
import { toListInput } from "@/modules/matching/hooks/feed-filters"
import { listDiscoveredOpportunities } from "@/modules/matching/server/actions"

export type FeedLoadError = MatchingError | "generic"

function appendUnique(current: readonly OpportunityCard[], next: readonly OpportunityCard[]) {
  const seen = new Set(current.map((card) => card.opportunityId))
  return [...current, ...next.filter((card) => !seen.has(card.opportunityId))]
}

export function useOpportunityFeed({ initialPage, filters }: { initialPage: OpportunityPage; filters: OpportunityFeedFilters }) {
  const [items, setItems] = useState<readonly OpportunityCard[]>(initialPage.items)
  const [cursor, setCursor] = useState(initialPage.nextCursor)
  const [total, setTotal] = useState(initialPage.total)
  const [loadError, setLoadError] = useState<FeedLoadError | null>(null)
  const [isLoading, startLoading] = useTransition()

  const loadMore = () => {
    if (cursor === null || isLoading) return
    setLoadError(null)
    startLoading(async () => {
      try {
        const result = await listDiscoveredOpportunities(toListInput(filters, cursor, OPPORTUNITY_LIST_LIMITS.pageSize))
        if (!result.ok) {
          setLoadError(result.error)
          return
        }
        setItems((current) => appendUnique(current, result.value.items))
        setCursor(result.value.nextCursor)
        setTotal(result.value.total)
      } catch {
        setLoadError("generic")
      }
    })
  }

  return { items, total, hasMore: cursor !== null, loadMore, isLoading, loadError }
}
