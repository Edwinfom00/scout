import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { getDiscoveryInsights, getLatestSearchRun, getOpportunityFeedPage } from "@/modules/matching/server/queries"
import { DiscoveryStatisticsCard } from "@/modules/matching/ui/components/discovery-statistics-card"
import { FeedFiltersDialog } from "@/modules/matching/ui/components/feed-filters-dialog"
import { FeedToolbar } from "@/modules/matching/ui/components/feed-toolbar"
import { LearnedDialog, StatisticsDialog } from "@/modules/matching/ui/components/insights-dialogs"
import { LearnedSignalsPanel } from "@/modules/matching/ui/components/learned-signals-panel"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { OpportunitiesActionsCard } from "@/modules/matching/ui/components/opportunities-actions-card"
import { FeedNavSlot, OpportunitiesWorkspaceProvider } from "@/modules/matching/ui/components/opportunities-workspace"
import { OpportunityFeed } from "@/modules/matching/ui/components/opportunity-feed"
import { OpportunitySearchAssistant } from "@/modules/matching/ui/components/opportunity-search-assistant"
import { SearchRunBanner } from "@/modules/matching/ui/components/search-run-banner"
import { SearchRunDialog } from "@/modules/matching/ui/components/search-run-dialog"

export async function OpportunityFeedView({ filters }: { filters: OpportunityFeedFilters }) {
  const page = await getOpportunityFeedPage(filters)
  return (
    <div className="flex flex-col gap-2">
      <FeedToolbar filters={filters} total={page.ok ? page.value.total : null} />
      {page.ok ? (
        <OpportunityFeed initialPage={page.value} filters={filters} now={new Date()} />
      ) : (
        <MatchingErrorMessage error={page.error} />
      )}
    </div>
  )
}

export async function OpportunitiesWorkspaceView({ children }: { children: React.ReactNode }) {
  const latest = await getLatestSearchRun()
  return (
    <OpportunitiesWorkspaceProvider latestRun={latest.ok ? latest.value : null} latestRunError={latest.ok ? null : latest.error}>
      {children}
      <OpportunitiesPanels />
    </OpportunitiesWorkspaceProvider>
  )
}

function OpportunitiesPanels() {
  return (
    <>
      <Suspense fallback={null}>
        <FeedFiltersDialog />
      </Suspense>
      <SearchRunDialog />
      <StatisticsDialog>
        <Suspense fallback={<PanelSkeleton />}>
          <DiscoveryStatisticsView />
        </Suspense>
      </StatisticsDialog>
      <LearnedDialog>
        <Suspense fallback={<PanelSkeleton />}>
          <LearnedSignalsView />
        </Suspense>
      </LearnedDialog>
    </>
  )
}

async function DiscoveryStatisticsView() {
  const insights = await getDiscoveryInsights()
  return <DiscoveryStatisticsCard statistics={insights.statistics} now={new Date()} />
}

async function LearnedSignalsView() {
  const insights = await getDiscoveryInsights()
  return <LearnedSignalsPanel learned={insights.learned} />
}

export { FeedNavSlot, OpportunitiesActionsCard, OpportunitySearchAssistant, SearchRunBanner }

export function OpportunitiesActionsSkeleton() {
  return <Skeleton className="h-72 rounded-md" aria-hidden />
}

export function OpportunityFeedSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-24 rounded-md" />
      <Skeleton className="h-96 rounded-md" />
      <Skeleton className="h-96 rounded-md" />
    </div>
  )
}

function PanelSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      <Skeleton className="h-28 rounded-md" />
      <Skeleton className="h-36 rounded-md" />
    </div>
  )
}
