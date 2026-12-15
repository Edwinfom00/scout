import { ArrowLeftIcon } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { getSearchHistory } from "@/modules/matching/server/queries"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { SearchHistoryList } from "@/modules/matching/ui/components/search-history-list"

export async function SearchHistoryView() {
  const [history, t] = await Promise.all([getSearchHistory(), getTranslations("matching.history")])
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="ghost"
        className="h-10 w-fit rounded-md"
        nativeButton={false}
        render={<Link href={WORKSPACE_ROUTES.opportunities} />}
      >
        <ArrowLeftIcon data-icon="inline-start" aria-hidden />
        {t("back")}
      </Button>
      <div className="flex flex-col gap-1 px-1 pb-2">
        <h1 className="text-lg font-semibold text-foreground">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>
      {history.ok ? <SearchHistoryList runs={history.value} now={new Date()} /> : <MatchingErrorMessage error={history.error} />}
    </div>
  )
}

export function SearchHistorySkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <Skeleton className="h-10 w-48 rounded-md" />
      <Skeleton className="h-12 w-72 rounded-md" />
      <Skeleton className="h-40 rounded-md" />
      <Skeleton className="h-40 rounded-md" />
    </div>
  )
}
