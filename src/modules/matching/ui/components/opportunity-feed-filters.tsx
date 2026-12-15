"use client"

import { SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { OpportunityFeedFilters as FeedFilters } from "@/modules/matching/@types"
import { activeFilterCount, DEFAULT_FEED_FILTERS } from "@/modules/matching/hooks/feed-filters"
import { useFeedFiltersDialog } from "@/modules/matching/hooks/use-feed-filters-dialog"
import { FeedFiltersDialog } from "@/modules/matching/ui/components/feed-filters-dialog"
import { FeedSortMenu } from "@/modules/matching/ui/components/feed-sort-menu"
import { InsightsDrawer } from "@/modules/matching/ui/components/insights-drawer"

type OpportunityFeedFiltersProps = {
  filters: FeedFilters
  total: number | null
  insights?: React.ReactNode
}

export function OpportunityFeedFilters({ filters, total, insights }: OpportunityFeedFiltersProps) {
  const t = useTranslations("matching")
  const dialog = useFeedFiltersDialog(filters)
  const count = activeFilterCount(filters) + (filters.query ? 1 : 0)

  return (
    <section aria-labelledby="feed-filters-title" className="flex flex-col gap-1">
      <h2 id="feed-filters-title" className="sr-only">
        {t("filters.label")}
      </h2>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1">
        <div className="flex min-w-0 basis-full items-center gap-2 sm:basis-0 sm:flex-1">
          {total !== null ? (
            <p className="shrink-0 text-xs font-medium text-muted-foreground" aria-live="polite">
              {t("feed.total", { count: total })}
            </p>
          ) : null}
          <span className="h-px flex-1 bg-border" aria-hidden />
        </div>
        <div className="ml-auto flex items-center gap-1">
        {insights ? <InsightsDrawer>{insights}</InsightsDrawer> : null}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 rounded-md text-xs text-muted-foreground"
          aria-haspopup="dialog"
          onClick={() => dialog.changeOpen(true)}
        >
          {dialog.isNavigating ? <Spinner data-icon="inline-start" /> : <SlidersHorizontalIcon data-icon="inline-start" aria-hidden />}
          {t("filters.more")}
          {count > 0 ? <span className="rounded-md bg-brand/10 px-1.5 text-brand">{count}</span> : null}
        </Button>
        <FeedSortMenu value={filters.sort} disabled={dialog.isNavigating} onChange={(sort) => dialog.apply({ sort })} />
        </div>
      </div>
      {count > 0 ? (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <p className="text-xs text-muted-foreground">{t("filters.activeCount", { count })}</p>
          {filters.query ? <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">“{filters.query}”</span> : null}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-xs"
            disabled={dialog.isNavigating}
            onClick={() => dialog.apply({ ...DEFAULT_FEED_FILTERS, sort: filters.sort })}
          >
            <XIcon data-icon="inline-start" aria-hidden />
            {t("filters.clearAll")}
          </Button>
        </div>
      ) : null}
      <FeedFiltersDialog {...dialog} />
    </section>
  )
}
