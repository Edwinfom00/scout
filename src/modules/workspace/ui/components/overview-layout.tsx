import { Suspense } from "react"
import { OverviewAside, OverviewAsideSkeleton } from "@/modules/workspace/ui/components/overview-aside"
import { OverviewFeed, OverviewFeedSkeleton } from "@/modules/workspace/ui/components/overview-feed"
import { OverviewSidebar, OverviewSidebarSkeleton } from "@/modules/workspace/ui/components/overview-sidebar"

export function OverviewLayout({ title }: { title: string }) {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)_18rem]">
      <h1 className="sr-only">{title}</h1>
      <aside className="md:sticky md:top-22 md:self-start">
        <Suspense fallback={<OverviewSidebarSkeleton />}>
          <OverviewSidebar />
        </Suspense>
      </aside>
      <div className="min-w-0">
        <Suspense fallback={<OverviewFeedSkeleton />}>
          <OverviewFeed />
        </Suspense>
      </div>
      <aside className="md:col-start-2 lg:sticky lg:top-22 lg:col-start-3 lg:row-start-1 lg:self-start">
        <Suspense fallback={<OverviewAsideSkeleton />}>
          <OverviewAside />
        </Suspense>
      </aside>
    </main>
  )
}
