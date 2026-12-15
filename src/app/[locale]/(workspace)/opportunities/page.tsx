import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { parseFeedFilters } from "@/modules/matching/hooks/feed-filters"
import { OpportunityFeedView } from "@/modules/matching/ui/views/opportunities-view"
import { OpportunitiesLayout } from "@/modules/workspace/ui/components/opportunities-layout"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("matching.metadata")
  return { title: t("feed") }
}

async function FeedContent({ searchParams }: Pick<PageProps<"/[locale]/opportunities">, "searchParams">) {
  return <OpportunityFeedView filters={parseFeedFilters(await searchParams)} />
}

export default async function OpportunitiesPage({ searchParams }: PageProps<"/[locale]/opportunities">) {
  const t = await getTranslations("matching.feed")
  return <OpportunitiesLayout title={t("title")} feed={<FeedContent searchParams={searchParams} />} />
}
