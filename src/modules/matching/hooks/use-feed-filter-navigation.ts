"use client"

import { useTransition } from "react"
import { usePathname, useRouter } from "@/i18n/navigation"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { feedFiltersToSearchParams } from "@/modules/matching/hooks/feed-filters"

export function useFeedFilterNavigation(filters: OpportunityFeedFilters) {
  const router = useRouter()
  const pathname = usePathname()
  const [isNavigating, startNavigating] = useTransition()

  const apply = (next: Partial<OpportunityFeedFilters>) => {
    const query = feedFiltersToSearchParams({ ...filters, ...next }).toString()
    startNavigating(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    })
  }

  return { apply, isNavigating }
}
