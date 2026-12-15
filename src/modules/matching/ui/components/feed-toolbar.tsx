"use client"

import { ChartNoAxesColumnIcon, ListFilterIcon, ScanSearchIcon, SparklesIcon, XIcon, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { CARD_CLASS, DEFAULT_FEED_OUTCOMES } from "@/modules/matching/constants/feed"
import { activeFilterCount, DEFAULT_FEED_FILTERS } from "@/modules/matching/hooks/feed-filters"
import { blocksNewSearch } from "@/modules/matching/hooks/search-run-status"
import { useCountryName } from "@/modules/matching/hooks/use-country-name"
import { useFeedFilterNavigation } from "@/modules/matching/hooks/use-feed-filter-navigation"
import { FeedSortMenu } from "@/modules/matching/ui/components/feed-sort-menu"
import { useOpportunitiesWorkspace, type OpportunitiesPanel } from "@/modules/matching/ui/components/opportunities-workspace"
import { StartSearchButton } from "@/modules/matching/ui/components/search-run-dialog"

const VISIBLE_COUNTRIES = 2

function PanelIconButton({ panel, icon: Icon, label, indicator }: { panel: OpportunitiesPanel; icon: LucideIcon; label: string; indicator?: boolean }) {
  const { openPanel } = useOpportunitiesWorkspace()
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="relative rounded-md text-muted-foreground hover:text-foreground"
            aria-label={label}
            aria-haspopup="dialog"
            onClick={() => openPanel(panel)}
          />
        }
      >
        <Icon aria-hidden />
        {indicator ? <span className="absolute top-1 right-1 size-1.5 animate-pulse rounded-full bg-brand motion-reduce:animate-none" aria-hidden /> : null}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

type ActiveChip = { key: string; label: string; clear: Partial<OpportunityFeedFilters> }

function useActiveChips(filters: OpportunityFeedFilters): ActiveChip[] {
  const t = useTranslations("matching")
  const countryName = useCountryName()
  const chips: ActiveChip[] = []
  const join = (values: readonly string[]) => values.join(", ")
  if (filters.query) chips.push({ key: "query", label: `“${filters.query}”`, clear: { query: null } })
  const outcomesChanged =
    filters.outcomes.length !== DEFAULT_FEED_OUTCOMES.length || filters.outcomes.some((outcome) => !DEFAULT_FEED_OUTCOMES.includes(outcome))
  if (outcomesChanged)
    chips.push({
      key: "outcomes",
      label: filters.outcomes.length === 0 ? t("filters.allOutcomes") : join(filters.outcomes.map((outcome) => t(`outcomes.${outcome}`))),
      clear: { outcomes: DEFAULT_FEED_OUTCOMES },
    })
  if (filters.minimumScore > 0)
    chips.push({ key: "score", label: t("filters.minimumScoreValue", { score: filters.minimumScore }), clear: { minimumScore: 0 } })
  if (filters.workplaceModes.length > 0)
    chips.push({ key: "modes", label: join(filters.workplaceModes.map((mode) => t(`workplaceModes.${mode}`))), clear: { workplaceModes: [] } })
  if (filters.countryCodes.length > 0) {
    const names = filters.countryCodes.slice(0, VISIBLE_COUNTRIES).map(countryName)
    const extra = filters.countryCodes.length - VISIBLE_COUNTRIES
    chips.push({ key: "countries", label: extra > 0 ? `${join(names)} +${extra}` : join(names), clear: { countryCodes: [] } })
  }
  if (filters.states.length > 0) chips.push({ key: "states", label: join(filters.states.map((state) => t(`states.${state}`))), clear: { states: [] } })
  if (filters.onlyNew) chips.push({ key: "new", label: t("filters.onlyNew"), clear: { onlyNew: false } })
  return chips
}

export function FeedToolbar({ filters, total }: { filters: OpportunityFeedFilters; total: number | null }) {
  const t = useTranslations("matching")
  const { openPanel, search } = useOpportunitiesWorkspace()
  const { apply, isNavigating } = useFeedFilterNavigation(filters)
  const count = activeFilterCount(filters) + (filters.query ? 1 : 0)
  const chips = useActiveChips(filters)

  return (
    <section aria-labelledby="feed-toolbar-title" className={cn(CARD_CLASS, "flex flex-col")}>
      <div className="flex items-center gap-2 px-4 py-3 max-sm:px-3">
        <div className="min-w-0 flex-1">
          <h2 id="feed-toolbar-title" className="truncate text-base leading-tight font-semibold text-foreground">
            {t("feed.heading")}
          </h2>
          {total !== null ? (
            <p className="truncate text-xs text-muted-foreground" aria-live="polite">
              {t("feed.total", { count: total })}
            </p>
          ) : null}
        </div>
        <StartSearchButton compact className="rounded-md md:hidden" />
        <div className="flex items-center gap-0.5">
          <PanelIconButton panel="run" icon={ScanSearchIcon} label={t("run.title")} indicator={blocksNewSearch(search.run)} />
          <PanelIconButton panel="statistics" icon={ChartNoAxesColumnIcon} label={t("statistics.title")} />
          <PanelIconButton panel="learned" icon={SparklesIcon} label={t("learned.title")} />
        </div>
        <span className="h-5 w-px bg-border max-sm:hidden" aria-hidden />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-md max-sm:px-2"
          aria-haspopup="dialog"
          aria-label={count > 0 ? `${t("filters.more")} (${t("filters.activeCount", { count })})` : t("filters.more")}
          onClick={() => openPanel("filters")}
        >
          {isNavigating ? <Spinner data-icon="inline-start" /> : <ListFilterIcon data-icon="inline-start" aria-hidden />}
          <span className="max-sm:hidden">{t("filters.more")}</span>
          {count > 0 ? <span className="rounded-md bg-brand/10 px-1.5 text-xs text-brand tabular-nums">{count}</span> : null}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t px-4 py-2 max-sm:px-3">
        <FeedSortMenu value={filters.sort} disabled={isNavigating} onChange={(sort) => apply({ sort })} />
        {chips.length > 0 ? <span className="mx-1 h-4 w-px bg-border" aria-hidden /> : null}
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            disabled={isNavigating}
            className="inline-flex h-7 max-w-56 items-center gap-1 rounded-full border border-brand/30 bg-brand/5 pr-1.5 pl-2.5 text-xs font-medium text-brand outline-none transition-colors hover:bg-brand/10 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
            aria-label={t("filters.removeChip", { filter: chip.label })}
            onClick={() => apply(chip.clear)}
          >
            <span className="truncate">{chip.label}</span>
            <XIcon className="size-3.5 shrink-0" aria-hidden />
          </button>
        ))}
        {chips.length > 1 ? (
          <Button
            type="button"
            variant="link"
            className="h-auto px-1 text-xs"
            disabled={isNavigating}
            onClick={() => apply({ ...DEFAULT_FEED_FILTERS, sort: filters.sort })}
          >
            {t("filters.clearAll")}
          </Button>
        ) : null}
      </div>
    </section>
  )
}
