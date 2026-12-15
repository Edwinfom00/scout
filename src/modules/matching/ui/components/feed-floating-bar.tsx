"use client"

import { useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { ArrowUpIcon, ChartNoAxesColumnIcon, HistoryIcon, ListFilterIcon, ScanSearchIcon, SearchIcon, SparklesIcon, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { activeFilterCount } from "@/modules/matching/hooks/feed-filters"
import { blocksNewSearch } from "@/modules/matching/hooks/search-run-status"
import { useFeedFilterNavigation } from "@/modules/matching/hooks/use-feed-filter-navigation"
import { FeedSortMenu } from "@/modules/matching/ui/components/feed-sort-menu"
import { useOpportunitiesWorkspace, type OpportunitiesPanel } from "@/modules/matching/ui/components/opportunities-workspace"

type FeedFloatingBarProps = {
  filters: OpportunityFeedFilters
  visible: boolean
  scrolled: boolean
  position: number
  total: number
  freshCount: number
  onShowFresh: () => void
  onBackToTop: () => void
}

type FeedNavControlsProps = Pick<FeedFloatingBarProps, "filters" | "onBackToTop">

function useFilterControl(filters: OpportunityFeedFilters) {
  const t = useTranslations("matching")
  const { openPanel } = useOpportunitiesWorkspace()
  const count = activeFilterCount(filters) + (filters.query ? 1 : 0)
  return {
    count,
    label: count > 0 ? `${t("filters.more")} (${t("filters.activeCount", { count })})` : t("filters.more"),
    open: () => openPanel("filters"),
  }
}

function FilterCount({ count }: { count: number }) {
  return count > 0 ? <span className="rounded-full bg-brand/10 px-1.5 text-xs text-brand tabular-nums">{count}</span> : null
}

function SortControl({ filters }: { filters: OpportunityFeedFilters }) {
  const { apply, isNavigating } = useFeedFilterNavigation(filters)
  return <FeedSortMenu value={filters.sort} disabled={isNavigating} onChange={(sort) => apply({ sort })} />
}

function FeedNavControls({ filters, onBackToTop }: FeedNavControlsProps) {
  const t = useTranslations("matching")
  const filter = useFilterControl(filters)

  return (
    <>
      <SortControl filters={filters} />
      <span className="flex-1" aria-hidden />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 shrink-0 rounded-full px-2.5"
        aria-haspopup="dialog"
        aria-label={filter.label}
        onClick={filter.open}
      >
        <ListFilterIcon data-icon="inline-start" aria-hidden />
        <span className="max-sm:hidden">{t("filters.more")}</span>
        <FilterCount count={filter.count} />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0 rounded-full" aria-label={t("feed.floating.backToTop")} onClick={onBackToTop}>
        <ArrowUpIcon aria-hidden />
      </Button>
    </>
  )
}

function DockControls({ filters, onBackToTop }: FeedNavControlsProps) {
  const t = useTranslations("matching")
  const filter = useFilterControl(filters)

  return (
    <div className="flex flex-col gap-2 border-t pt-2">
      <div className="flex min-w-0">
        <SortControl filters={filters} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 min-w-0 rounded-md"
          aria-haspopup="dialog"
          aria-label={filter.label}
          onClick={filter.open}
        >
          <ListFilterIcon data-icon="inline-start" aria-hidden />
          <span className="truncate">{t("filters.more")}</span>
          <FilterCount count={filter.count} />
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-8 min-w-0 rounded-md" onClick={onBackToTop}>
          <ArrowUpIcon data-icon="inline-start" aria-hidden />
          <span className="truncate">{t("feed.floating.top")}</span>
        </Button>
      </div>
    </div>
  )
}

function FreshOffersButton({ count, onClick, className }: { count: number; onClick: () => void; className?: string }) {
  const t = useTranslations("matching.feed.floating")
  return (
    <Button type="button" size="sm" className={cn("h-9 rounded-full bg-brand px-3 text-white hover:bg-brand/90", className)} onClick={onClick}>
      <ArrowUpIcon data-icon="inline-start" aria-hidden />
      {t("newOffers", { count })}
    </Button>
  )
}

const SHORTCUT_CLASS = "size-8 shrink-0 rounded-md text-muted-foreground hover:text-foreground"

function ShortcutTooltip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function PanelShortcut({ panel, icon: Icon, label, indicator }: { panel: OpportunitiesPanel; icon: LucideIcon; label: string; indicator?: boolean }) {
  const { openPanel } = useOpportunitiesWorkspace()
  return (
    <ShortcutTooltip label={label}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(SHORTCUT_CLASS, "relative")}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => openPanel(panel)}
      >
        <Icon aria-hidden />
        {indicator ? <span className="absolute top-1 right-1 size-1.5 animate-pulse rounded-full bg-brand motion-reduce:animate-none" aria-hidden /> : null}
      </Button>
    </ShortcutTooltip>
  )
}

function FeedNavShortcuts() {
  const t = useTranslations("matching")
  const { search } = useOpportunitiesWorkspace()
  const running = blocksNewSearch(search.run)
  const busy = running || search.isStarting
  const runLabel = running ? t("search.running") : search.isStarting ? t("search.submitting") : t("search.submit")

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 min-w-0 flex-1 rounded-md border-brand/30 text-brand hover:bg-brand/5 hover:text-brand"
        disabled={busy}
        aria-busy={busy}
        onClick={search.start}
      >
        {busy ? <Spinner data-icon="inline-start" /> : <SearchIcon data-icon="inline-start" aria-hidden />}
        <span className="truncate">{runLabel}</span>
      </Button>
      <PanelShortcut panel="run" icon={ScanSearchIcon} label={t("run.title")} indicator={running} />
      <PanelShortcut panel="statistics" icon={ChartNoAxesColumnIcon} label={t("statistics.title")} />
      <PanelShortcut panel="learned" icon={SparklesIcon} label={t("learned.title")} />
      <ShortcutTooltip label={t("search.historyLink")}>
        <Link
          href={WORKSPACE_ROUTES.searchHistory}
          aria-label={t("search.historyLink")}
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }), SHORTCUT_CLASS)}
        >
          <HistoryIcon aria-hidden />
        </Link>
      </ShortcutTooltip>
    </div>
  )
}

function FeedNavDock({ filters, scrolled, position, total, freshCount, onShowFresh, onBackToTop }: FeedFloatingBarProps) {
  const t = useTranslations("matching.feed.floating")
  const shown = scrolled || freshCount > 0
  const progress = total > 0 ? Math.min(100, (position / total) * 100) : 0

  return (
    <div
      inert={!shown}
      className={cn(
        "grid transition-[grid-template-rows,opacity,margin] duration-300 motion-reduce:transition-none",
        shown ? "grid-rows-[1fr] opacity-100" : "-mb-2 grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <section role="toolbar" aria-label={t("label")} className={cn(CARD_CLASS, "flex flex-col gap-2.5 p-3")}>
          {freshCount > 0 ? <FreshOffersButton count={freshCount} onClick={onShowFresh} className="w-full" /> : null}
          {position > 0 ? (
            <div className="flex flex-col gap-1.5 px-1">
              <p className="text-xs font-medium text-foreground tabular-nums">{t("progress", { current: position, total })}</p>
              <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}
          <DockControls filters={filters} onBackToTop={onBackToTop} />
          <div className="border-t pt-2">
            <FeedNavShortcuts />
          </div>
        </section>
      </div>
    </div>
  )
}

function FeedNavPill({ filters, visible, position, total, freshCount, onShowFresh, onBackToTop }: FeedFloatingBarProps) {
  const t = useTranslations("matching.feed.floating")
  const shown = visible || freshCount > 0

  return (
    <div
      role="toolbar"
      aria-label={t("label")}
      inert={!shown}
      className={cn(
        "fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.75rem)] z-20 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-1 rounded-full bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 transition-[opacity,translate] duration-200 motion-reduce:transition-none md:hidden",
        shown ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      {freshCount > 0 ? (
        <FreshOffersButton count={freshCount} onClick={onShowFresh} />
      ) : (
        <>
          {position > 0 ? (
            <span className="px-2 text-xs font-medium text-muted-foreground tabular-nums">{t("position", { current: position, total })}</span>
          ) : null}
          <FeedNavControls filters={filters} onBackToTop={onBackToTop} />
        </>
      )}
    </div>
  )
}

function subscribeToNothing() {
  return () => {}
}

function useHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
}

export function FeedFloatingBar(props: FeedFloatingBarProps) {
  const { navSlots } = useOpportunitiesWorkspace()
  const hydrated = useHydrated()
  return (
    <>
      {hydrated && navSlots.column ? createPortal(<FeedNavDock {...props} />, navSlots.column) : null}
      {hydrated && navSlots.rail ? createPortal(<FeedNavDock {...props} />, navSlots.rail) : null}
      <FeedNavPill {...props} />
    </>
  )
}
