"use client"

import { useRef } from "react"
import { BriefcaseBusinessIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { OpportunityFeedFilters, OpportunityPage } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { activeFilterCount, DEFAULT_FEED_FILTERS, feedFiltersKey } from "@/modules/matching/hooks/feed-filters"
import { scrollToFeedTop, useFeedScroll } from "@/modules/matching/hooks/use-feed-scroll"
import { useFeedFilterNavigation } from "@/modules/matching/hooks/use-feed-filter-navigation"
import { useInfiniteScroll } from "@/modules/matching/hooks/use-infinite-scroll"
import { useOpportunityFeed } from "@/modules/matching/hooks/use-opportunity-feed"
import { usePresentedTracker } from "@/modules/matching/hooks/use-presented-tracker"
import { FeedFloatingBar } from "@/modules/matching/ui/components/feed-floating-bar"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { OpportunityCard } from "@/modules/matching/ui/components/opportunity-card"

type OpportunityFeedProps = {
  initialPage: OpportunityPage
  filters: OpportunityFeedFilters
  now: Date
}

function FeedEmpty({ filters }: { filters: OpportunityFeedFilters }) {
  const t = useTranslations("matching.feed")
  const { apply, isNavigating } = useFeedFilterNavigation(filters)
  const filtered = activeFilterCount(filters) > 0 || filters.query !== null
  return (
    <div className={`${CARD_CLASS} flex flex-col items-center gap-2 px-6 py-10 text-center`}>
      <span className="flex size-10 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
        <BriefcaseBusinessIcon className="size-5" />
      </span>
      <h3 className="text-sm font-semibold text-foreground">{t(filtered ? "emptyFilteredTitle" : "emptyTitle")}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{t(filtered ? "emptyFilteredDescription" : "emptyDescription")}</p>
      {filtered ? (
        <Button
          type="button"
          variant="outline"
          className="mt-2 h-10 rounded-md"
          disabled={isNavigating}
          onClick={() => apply(DEFAULT_FEED_FILTERS)}
        >
          {t("clearFilters")}
        </Button>
      ) : null}
    </div>
  )
}

function FeedList({ initialPage, filters, now }: OpportunityFeedProps) {
  const t = useTranslations("matching.feed")
  const { items, total, hasMore, loadMore, isLoading, loadError, freshCount, showFresh } = useOpportunityFeed({ initialPage, filters })
  const listRef = useRef<HTMLOListElement>(null)
  const scroll = useFeedScroll(listRef)
  const track = usePresentedTracker()
  const sentinel = useInfiniteScroll({ enabled: hasMore && !isLoading && loadError === null, onReach: loadMore })

  if (items.length === 0) return <FeedEmpty filters={filters} />

  return (
    <div className="flex flex-col gap-2">
      <p className="sr-only" aria-live="polite">
        {t("showing", { shown: items.length, total })}
      </p>
      <ol ref={listRef} className="flex flex-col gap-2">
        {items.map((card) => (
          <li key={card.opportunityId}>
            <OpportunityCard card={card} now={now} trackRef={track} />
          </li>
        ))}
      </ol>
      <div ref={sentinel} aria-hidden />
      <MatchingErrorMessage error={loadError} />
      {isLoading ? (
        <p className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground" role="status">
          <Spinner aria-hidden />
          {t("loadingMore")}
        </p>
      ) : null}
      {loadError !== null && hasMore ? (
        <Button type="button" variant="outline" className="h-10 w-full rounded-md" onClick={loadMore}>
          {t("retry")}
        </Button>
      ) : null}
      {!hasMore ? <p className="py-2 text-center text-xs text-muted-foreground">{t("allLoaded")}</p> : null}
      <FeedFloatingBar
        filters={filters}
        visible={scroll.visible}
        scrolled={scroll.scrolled}
        position={scroll.position}
        total={total}
        freshCount={freshCount}
        onShowFresh={() => {
          showFresh()
          scrollToFeedTop()
        }}
        onBackToTop={scrollToFeedTop}
      />
    </div>
  )
}

export function OpportunityFeed(props: OpportunityFeedProps) {
  return <FeedList key={feedFiltersKey(props.filters)} {...props} />
}
