import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import {
  OpportunitiesActionsCard,
  OpportunitiesActionsSkeleton,
  OpportunitiesWorkspaceView,
  OpportunityFeedSkeleton,
  SearchRunBanner,
} from "@/modules/matching/ui/views/opportunities-view"
import { getOverviewProfile } from "@/modules/workspace/server/queries"
import { OverviewProfileCard } from "@/modules/workspace/ui/components/overview-profile-card"

const GRID_CLASS =
  "mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[19.5rem_minmax(0,1fr)]"

type OpportunitiesLayoutProps = {
  title: string
  feed: React.ReactNode
}

async function OpportunitiesProfileCard() {
  const profile = await getOverviewProfile()
  return profile ? <OverviewProfileCard profile={profile} /> : null
}

function ProfileCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-md bg-card ring-1 ring-foreground/10" aria-hidden>
      <Skeleton className="h-16 rounded-none" />
      <div className="flex flex-col gap-2 px-4 pb-4">
        <Skeleton className="-mt-10 size-20 rounded-full ring-4 ring-card" />
        <Skeleton className="mt-1 h-5 w-32" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  )
}

function OpportunitiesLayoutSkeleton() {
  return (
    <div className={GRID_CLASS} aria-hidden>
      <div className="hidden flex-col gap-2 md:flex">
        <ProfileCardSkeleton />
        <OpportunitiesActionsSkeleton />
      </div>
      <OpportunityFeedSkeleton />
    </div>
  )
}

export function OpportunitiesLayout({ title, feed }: OpportunitiesLayoutProps) {
  return (
    <Suspense fallback={<OpportunitiesLayoutSkeleton />}>
      <OpportunitiesWorkspaceView>
        <main className={GRID_CLASS}>
          <h1 className="sr-only">{title}</h1>
          <aside className="hidden md:sticky md:top-22 md:flex md:flex-col md:gap-2 md:self-start">
            <Suspense fallback={<ProfileCardSkeleton />}>
              <OpportunitiesProfileCard />
            </Suspense>
            <Suspense fallback={<OpportunitiesActionsSkeleton />}>
              <OpportunitiesActionsCard />
            </Suspense>
          </aside>
          <div className="flex min-w-0 flex-col gap-2">
            <SearchRunBanner />
            <Suspense fallback={<OpportunityFeedSkeleton />}>{feed}</Suspense>
          </div>
        </main>
      </OpportunitiesWorkspaceView>
    </Suspense>
  )
}
