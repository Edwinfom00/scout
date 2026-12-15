"use client"

import { useState } from "react"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { DEFAULT_FEED_FILTERS } from "@/modules/matching/hooks/feed-filters"
import { useFeedFilterNavigation } from "@/modules/matching/hooks/use-feed-filter-navigation"

export function useFeedFiltersDialog(filters: OpportunityFeedFilters) {
  const navigation = useFeedFilterNavigation(filters)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filters)

  const changeOpen = (next: boolean) => {
    if (next) setDraft(filters)
    setOpen(next)
  }

  const update = (next: Partial<OpportunityFeedFilters>) => setDraft((current) => ({ ...current, ...next }))

  const reset = () => setDraft({ ...DEFAULT_FEED_FILTERS, sort: filters.sort })

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = draft.query?.replace(/\s+/g, " ").trim() ?? ""
    navigation.apply({ ...draft, query: query === "" ? null : query })
    setOpen(false)
  }

  return { open, changeOpen, draft, update, reset, onSubmit, apply: navigation.apply, isNavigating: navigation.isNavigating }
}
