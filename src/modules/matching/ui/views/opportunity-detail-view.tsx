import { notFound } from "next/navigation"
import { Skeleton } from "@/components/ui/skeleton"
import { getOpportunityDetail } from "@/modules/matching/server/queries"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { OpportunityDetail } from "@/modules/matching/ui/components/opportunity-detail"

export async function OpportunityDetailView({ opportunityId }: { opportunityId: string }) {
  const result = await getOpportunityDetail(opportunityId)
  if (!result.ok) {
    if (result.error === "not_found" || result.error === "invalid_input") notFound()
    return <MatchingErrorMessage error={result.error} />
  }
  return <OpportunityDetail detail={result.value} now={new Date()} />
}

export function OpportunityDetailSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]" aria-hidden>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-48 rounded-md" />
        <Skeleton className="h-72 rounded-md" />
        <Skeleton className="h-96 rounded-md" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-80 rounded-md" />
        <Skeleton className="h-56 rounded-md" />
      </div>
    </div>
  )
}
