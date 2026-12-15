import { Suspense } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { SearchHistorySkeleton, SearchHistoryView } from "@/modules/matching/ui/views/search-history-view"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("matching.metadata")
  return { title: t("history") }
}

export default function SearchHistoryPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Suspense fallback={<SearchHistorySkeleton />}>
        <SearchHistoryView />
      </Suspense>
    </main>
  )
}
