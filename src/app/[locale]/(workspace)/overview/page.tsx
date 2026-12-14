import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { OverviewFeed, OverviewFeedSkeleton } from "@/modules/workspace/ui/components/overview-feed"
import { OverviewSidebar, OverviewSidebarSkeleton } from "@/modules/workspace/ui/components/overview-sidebar"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("workspace.overview")
  return { title: t("metadataTitle") }
}

export default async function OverviewPage() {
  const t = await getTranslations("workspace.overview")
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,36rem)]">
      <h1 className="sr-only">{t("title")}</h1>
      <aside className="md:sticky md:top-22 md:self-start">
        <Suspense fallback={<OverviewSidebarSkeleton />}>
          <OverviewSidebar />
        </Suspense>
      </aside>
      <Suspense fallback={<OverviewFeedSkeleton />}>
        <OverviewFeed />
      </Suspense>
    </main>
  )
}
