import { Suspense } from "react"
import {
  DiscoveryInsightsSkeleton,
  DiscoveryInsightsView,
  OpportunityFeedSkeleton,
  SearchComposerSkeleton,
  SearchComposerView,
} from "@/modules/matching/ui/views/opportunities-view"
import { OverviewSidebar, OverviewSidebarSkeleton } from "@/modules/workspace/ui/components/overview-sidebar"

type OpportunitiesLayoutProps = {
  title: string
  feed: React.ReactNode
}

export function OpportunitiesLayout({ title, feed }: OpportunitiesLayoutProps) {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)_18rem]">
      <h1 className="sr-only">{title}</h1>
      <aside className="hidden md:sticky md:top-22 md:block md:self-start">
        <Suspense fallback={<OverviewSidebarSkeleton />}>
          <OverviewSidebar />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-col gap-2">
        <Suspense fallback={<SearchComposerSkeleton />}>
          <SearchComposerView />
        </Suspense>
        <Suspense fallback={<OpportunityFeedSkeleton />}>{feed}</Suspense>
      </div>
      <aside className="hidden lg:sticky lg:top-22 lg:col-start-3 lg:row-start-1 lg:block lg:self-start">
        <Suspense fallback={<DiscoveryInsightsSkeleton />}>
          <DiscoveryInsightsView />
        </Suspense>
      </aside>
    </main>
  )
}
