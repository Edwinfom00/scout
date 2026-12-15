import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { getDiscoveryInsights, getLatestSearchRun, getOpportunityFeedPage } from "@/modules/matching/server/queries"
import { DiscoveryStatisticsCard } from "@/modules/matching/ui/components/discovery-statistics-card"
import { LearnedSignalsPanel } from "@/modules/matching/ui/components/learned-signals-panel"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { OpportunityFeed } from "@/modules/matching/ui/components/opportunity-feed"
import { OpportunityFeedFilters as FeedFilters } from "@/modules/matching/ui/components/opportunity-feed-filters"
import { OpportunitySearchComposer } from "@/modules/matching/ui/components/opportunity-search-composer"

export async function OpportunityFeedView({ filters }: { filters: OpportunityFeedFilters }) {
  const page = await getOpportunityFeedPage(filters)
  return (
    <div className="flex flex-col gap-2">
      <FeedFilters
        filters={filters}
        total={page.ok ? page.value.total : null}
        insights={
          <Suspense fallback={<DiscoveryInsightsSkeleton />}>
            <DiscoveryInsightsView />
          </Suspense>
        }
      />
      {page.ok ? (
        <OpportunityFeed initialPage={page.value} filters={filters} now={new Date()} />
      ) : (
        <MatchingErrorMessage error={page.error} />
      )}
    </div>
  )
}

export async function SearchComposerView() {
  const latest = await getLatestSearchRun()
  return (
    <div className="flex flex-col gap-2">
      <OpportunitySearchComposer latestRun={latest.ok ? latest.value : null} now={new Date()} />
      {!latest.ok ? <MatchingErrorMessage error={latest.error} /> : null}
    </div>
  )
}

export async function DiscoveryInsightsView() {
  const insights = await getDiscoveryInsights()
  return (
    <div className="flex flex-col gap-2">
      <DiscoveryStatisticsCard statistics={insights.statistics} now={new Date()} />
      <LearnedSignalsPanel learned={insights.learned} />
    </div>
  )
}

export function SearchComposerSkeleton() {
  return <Skeleton className="h-32 rounded-md" aria-hidden />
}

export function OpportunityFeedSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-7 rounded-md" />
      <Skeleton className="h-96 rounded-md" />
      <Skeleton className="h-96 rounded-md" />
    </div>
  )
}

export function DiscoveryInsightsSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-72 rounded-md" />
      <Skeleton className="h-36 rounded-md" />
    </div>
  )
}
