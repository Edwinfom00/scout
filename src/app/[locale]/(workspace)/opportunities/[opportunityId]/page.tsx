import { Suspense } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { OpportunityDetailSkeleton, OpportunityDetailView } from "@/modules/matching/ui/views/opportunity-detail-view"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("matching.metadata")
  return { title: t("detail") }
}

async function DetailContent({ params }: Pick<PageProps<"/[locale]/opportunities/[opportunityId]">, "params">) {
  const { opportunityId } = await params
  return <OpportunityDetailView opportunityId={opportunityId} />
}

export default function OpportunityPage({ params }: PageProps<"/[locale]/opportunities/[opportunityId]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <Suspense fallback={<OpportunityDetailSkeleton />}>
        <DetailContent params={params} />
      </Suspense>
    </main>
  )
}
