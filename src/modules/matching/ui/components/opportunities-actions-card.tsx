"use client"

import { ChartNoAxesColumnIcon, HistoryIcon, ListFilterIcon, ScanSearchIcon, SearchIcon, SparklesIcon, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Spinner } from "@/components/ui/spinner"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { activeFilterCount } from "@/modules/matching/hooks/feed-filters"
import { blocksNewSearch, isWaitingAutomaticRun } from "@/modules/matching/hooks/search-run-status"
import { useCurrentFeedFilters } from "@/modules/matching/hooks/use-current-feed-filters"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { useOpportunitiesWorkspace, type OpportunitiesPanel } from "@/modules/matching/ui/components/opportunities-workspace"

const ROW_CLASS =
  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-semibold text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

function PanelRow({ panel, icon: Icon, label, trailing }: { panel: OpportunitiesPanel; icon: LucideIcon; label: string; trailing?: React.ReactNode }) {
  const { openPanel } = useOpportunitiesWorkspace()
  return (
    <li>
      <button type="button" className={ROW_CLASS} aria-haspopup="dialog" onClick={() => openPanel(panel)}>
        <Icon className="size-5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {trailing}
      </button>
    </li>
  )
}

function RunStatus() {
  const t = useTranslations("matching.run")
  const { search } = useOpportunitiesWorkspace()
  const { run } = search
  if (run === null) return null
  if (blocksNewSearch(run)) return <Spinner className="size-3.5 text-brand" aria-label={t("states.running")} />
  const label = isWaitingAutomaticRun(run) ? t("followUpScheduled") : t(`states.${run.state}`)
  return <span className="max-w-24 truncate text-xs font-normal text-muted-foreground">{label}</span>
}

export function OpportunitiesActionsCard() {
  const t = useTranslations("matching")
  const { search } = useOpportunitiesWorkspace()
  const filters = useCurrentFeedFilters()
  const filterCount = activeFilterCount(filters) + (filters.query ? 1 : 0)
  const running = blocksNewSearch(search.run)
  const busy = running || search.isStarting

  return (
    <nav aria-label={t("workspace.actions")} className={cn(CARD_CLASS, "flex flex-col p-2")}>
      <ul className="flex flex-col">
        <PanelRow
          panel="filters"
          icon={ListFilterIcon}
          label={t("filters.more")}
          trailing={filterCount > 0 ? <span className="rounded-md bg-brand/10 px-1.5 text-xs text-brand tabular-nums">{filterCount}</span> : null}
        />
        <PanelRow panel="run" icon={ScanSearchIcon} label={t("run.title")} trailing={<RunStatus />} />
        <PanelRow panel="statistics" icon={ChartNoAxesColumnIcon} label={t("statistics.title")} />
        <PanelRow panel="learned" icon={SparklesIcon} label={t("learned.title")} />
        <li>
          <Link href={WORKSPACE_ROUTES.searchHistory} className={ROW_CLASS}>
            <HistoryIcon className="size-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{t("search.historyLink")}</span>
          </Link>
        </li>
      </ul>
      <div className="mx-3 my-2 h-px bg-border" aria-hidden />
      <button
        type="button"
        className={cn(ROW_CLASS, "text-brand hover:bg-brand/5 disabled:cursor-not-allowed disabled:opacity-70")}
        disabled={busy}
        aria-busy={busy}
        onClick={search.start}
      >
        {busy ? <Spinner className="size-5 shrink-0" aria-hidden /> : <SearchIcon className="size-5 shrink-0" aria-hidden />}
        <span className="min-w-0 flex-1">{running ? t("search.running") : search.isStarting ? t("search.submitting") : t("search.submit")}</span>
      </button>
      {search.startError ? (
        <div className="px-3 pb-2">
          <MatchingErrorMessage error={search.startError} />
        </div>
      ) : null}
    </nav>
  )
}
