import { getTranslations } from "next-intl/server"
import { Skeleton } from "@/components/ui/skeleton"
import { getOverviewAside, getOverviewConnections } from "@/modules/workspace/server/queries"
import { OverviewDocumentsCard } from "@/modules/workspace/ui/components/overview-documents-card"
import { OverviewToolsCard } from "@/modules/workspace/ui/components/overview-tools-card"

export async function OverviewAside() {
  const [aside, connections, t] = await Promise.all([
    getOverviewAside(),
    getOverviewConnections(),
    getTranslations("workspace.overview.aside"),
  ])
  if (!aside) return null

  return (
    <div className="flex flex-col gap-2">
      <OverviewDocumentsCard documents={aside.documents} />
      <OverviewToolsCard tools={aside.tools} connections={connections} />
      <p className="px-1 pt-2 text-center text-xs text-muted-foreground">{t("footer", { year: new Date().getFullYear() })}</p>
    </div>
  )
}

export function OverviewAsideSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-44 rounded-md" />
      <Skeleton className="h-36 rounded-md" />
    </div>
  )
}
