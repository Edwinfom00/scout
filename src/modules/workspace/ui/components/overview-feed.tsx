import { Suspense } from "react"
import { getTranslations } from "next-intl/server"
import { Skeleton } from "@/components/ui/skeleton"
import { getOverviewFeed } from "@/modules/workspace/server/queries"
import { OverviewFeedItem } from "@/modules/workspace/ui/components/overview-feed-item"
import {
  OpportunitiesPreviewSkeleton,
  OpportunitiesPreviewView,
} from "@/modules/matching/ui/views/opportunities-preview-view"

export async function OverviewFeed() {
  const [feed, t] = await Promise.all([getOverviewFeed(), getTranslations("workspace.overview.feed")])
  if (!feed) return null
  const now = new Date()

  return (
    <div className="flex flex-col gap-2">
      <Suspense fallback={<OpportunitiesPreviewSkeleton />}>
        <OpportunitiesPreviewView />
      </Suspense>
      <section aria-labelledby="overview-activity" className="flex flex-col gap-2">
        <div className="flex items-center gap-3 py-1">
          <h2 id="overview-activity" className="shrink-0 text-xs font-medium text-muted-foreground">
            {t("activityTitle")}
          </h2>
          <span className="h-px flex-1 bg-border" aria-hidden />
        </div>
        {feed.events.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {feed.events.map((event, index) => (
              <li key={`${event.kind}-${index}`}>
                <OverviewFeedItem event={event} profile={feed.profile} now={now} />
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-md bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/10">{t("empty")}</p>
        )}
      </section>
    </div>
  )
}

export function OverviewFeedSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-56 rounded-md" />
      <Skeleton className="mt-6 h-28 rounded-md" />
      <Skeleton className="h-28 rounded-md" />
      <Skeleton className="h-28 rounded-md" />
    </div>
  )
}
