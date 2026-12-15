"use client"

import { useState } from "react"
import {
  ArrowDownUpIcon,
  BookmarkIcon,
  Building2Icon,
  CheckIcon,
  GaugeIcon,
  GlobeIcon,
  RotateCcwIcon,
  SparklesIcon,
  TargetIcon,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { EntryDialog, ENTRY_DIALOG_BODY_CLASS, ENTRY_DIALOG_FOOTER_CLASS, ENTRY_DIALOG_INPUT_CLASS } from "@/components/shared/entry-dialog"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { FEED_QUERY_MAX_LENGTH, FEED_SORTS, MINIMUM_SCORE_OPTIONS } from "@/modules/matching/constants/feed"
import { MATCH_OUTCOMES, OPPORTUNITY_USER_STATES } from "@/modules/matching/constants/matching"
import { activeFilterCount, toggleMember } from "@/modules/matching/hooks/feed-filters"
import { useCurrentFeedFilters } from "@/modules/matching/hooks/use-current-feed-filters"
import { useFeedFiltersDialog } from "@/modules/matching/hooks/use-feed-filters-dialog"
import { CountryFilterPicker } from "@/modules/matching/ui/components/country-filter-picker"
import { usePanelState } from "@/modules/matching/ui/components/opportunities-workspace"
import { OPPORTUNITY_WORKPLACE_MODES } from "@/modules/opportunity-index/constants/opportunity"

const QUERY_ID = "feed-filter-query"
const ONLY_NEW_ID = "feed-filter-only-new"

export const FILTER_PILL_CLASS = cn(PROPERTY_PILL_CLASS, "h-8 max-w-64 px-3 text-[13px]")

export const FILTER_PILL_SELECTED_CLASS = "border-brand/40 bg-brand/10 text-brand hover:bg-brand/15"

function FilterSection({ icon: Icon, label, hint, children }: { icon: LucideIcon; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5 border-t py-4">
      <legend className="float-left flex w-full items-center gap-2 text-[13px] font-semibold text-foreground">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        {label}
        {hint ? <span className="ml-auto text-xs font-normal text-muted-foreground">{hint}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  )
}

function FilterPill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={cn(FILTER_PILL_CLASS, selected && FILTER_PILL_SELECTED_CLASS)}>
      {selected ? <CheckIcon aria-hidden /> : null}
      <span>{children}</span>
    </button>
  )
}

export function FeedFiltersDialog() {
  const t = useTranslations("matching")
  const filters = useCurrentFeedFilters()
  const panel = usePanelState("filters")
  const { open, onOpenChange, draft, update, reset, onSubmit, isNavigating } = useFeedFiltersDialog({ filters, ...panel })
  const [isExpanded, setIsExpanded] = useState(false)
  const draftCount = activeFilterCount(draft) + (draft.query?.trim() ? 1 : 0)
  const selectedHint = (count: number) => (count > 0 ? t("filters.selectedCount", { count }) : undefined)

  return (
    <EntryDialog
      open={open}
      title={t("filters.dialogTitle")}
      description={t("filters.dialogDescription")}
      titleFieldId={QUERY_ID}
      breadcrumb={t("workspace.breadcrumb")}
      isExpanded={isExpanded}
      onToggleExpanded={() => setIsExpanded((value) => !value)}
      onRequestClose={() => onOpenChange(false)}
      isNew={false}
      isConfirmOpen={false}
      onConfirmOpenChange={() => undefined}
      onSaveDraft={() => onOpenChange(false)}
      onDiscard={() => onOpenChange(false)}
      busy={isNavigating}
    >
      <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className={ENTRY_DIALOG_BODY_CLASS}>
          <Input
            id={QUERY_ID}
            type="search"
            autoComplete="off"
            value={draft.query ?? ""}
            maxLength={FEED_QUERY_MAX_LENGTH}
            placeholder={t("filters.queryPlaceholder")}
            aria-label={t("filters.query")}
            className={cn(ENTRY_DIALOG_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
            onChange={(event) => update({ query: event.target.value })}
          />
          <p className="pb-3 text-sm text-muted-foreground">{t("filters.dialogDescription")}</p>

          <FilterSection icon={TargetIcon} label={t("filters.outcome")} hint={selectedHint(draft.outcomes.length)}>
            {MATCH_OUTCOMES.map((value) => (
              <FilterPill key={value} selected={draft.outcomes.includes(value)} onClick={() => update({ outcomes: toggleMember(draft.outcomes, value) })}>
                {t(`outcomes.${value}`)}
              </FilterPill>
            ))}
          </FilterSection>

          <FilterSection icon={GaugeIcon} label={t("filters.minimumScore")}>
            {MINIMUM_SCORE_OPTIONS.map((score) => (
              <FilterPill key={score} selected={draft.minimumScore === score} onClick={() => update({ minimumScore: score })}>
                {score === 0 ? t("filters.minimumScoreAny") : t("filters.minimumScoreValue", { score })}
              </FilterPill>
            ))}
          </FilterSection>

          <FilterSection icon={Building2Icon} label={t("filters.workplaceMode")} hint={selectedHint(draft.workplaceModes.length)}>
            {OPPORTUNITY_WORKPLACE_MODES.map((value) => (
              <FilterPill
                key={value}
                selected={draft.workplaceModes.includes(value)}
                onClick={() => update({ workplaceModes: toggleMember(draft.workplaceModes, value) })}
              >
                {t(`workplaceModes.${value}`)}
              </FilterPill>
            ))}
          </FilterSection>

          <FilterSection icon={GlobeIcon} label={t("filters.countries")} hint={selectedHint(draft.countryCodes.length)}>
            <CountryFilterPicker selected={draft.countryCodes} onChange={(countryCodes) => update({ countryCodes })} />
          </FilterSection>

          <FilterSection icon={BookmarkIcon} label={t("filters.state")} hint={selectedHint(draft.states.length)}>
            {OPPORTUNITY_USER_STATES.map((value) => (
              <FilterPill key={value} selected={draft.states.includes(value)} onClick={() => update({ states: toggleMember(draft.states, value) })}>
                {t(`states.${value}`)}
              </FilterPill>
            ))}
          </FilterSection>

          <FilterSection icon={ArrowDownUpIcon} label={t("filters.sortHeading")}>
            {FEED_SORTS.map((sort) => (
              <FilterPill key={sort} selected={draft.sort === sort} onClick={() => update({ sort })}>
                {t(`filters.sorts.${sort}`)}
              </FilterPill>
            ))}
          </FilterSection>

          <div className="mb-4 flex items-center gap-3 rounded-md bg-muted/40 p-3 ring-1 ring-foreground/5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
              <SparklesIcon className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <label htmlFor={ONLY_NEW_ID} className="text-[13px] font-semibold text-foreground">
                {t("filters.onlyNew")}
              </label>
              <p className="text-xs text-muted-foreground">{t("filters.onlyNewHint")}</p>
            </div>
            <Switch id={ONLY_NEW_ID} checked={draft.onlyNew} onCheckedChange={(onlyNew) => update({ onlyNew })} />
          </div>
        </div>

        <div className={ENTRY_DIALOG_FOOTER_CLASS}>
          <div className="mr-auto flex min-w-0 items-center gap-2">
            <Button type="button" variant="ghost" size="sm" className="rounded-md border text-muted-foreground" onClick={reset}>
              <RotateCcwIcon data-icon="inline-start" aria-hidden />
              <span className="max-sm:hidden">{t("filters.reset")}</span>
              <span className="sm:hidden">{t("filters.resetShort")}</span>
            </Button>
            {draftCount > 0 ? (
              <span className="truncate text-xs text-muted-foreground max-sm:hidden" aria-live="polite">
                {t("filters.activeCount", { count: draftCount })}
              </span>
            ) : null}
          </div>
          <Button type="button" variant="outline" size="sm" className="rounded-md max-sm:hidden" onClick={() => onOpenChange(false)}>
            {t("filters.cancel")}
          </Button>
          <Button type="submit" size="sm" className="rounded-md max-sm:h-9 max-sm:px-4" disabled={isNavigating} aria-busy={isNavigating}>
            {isNavigating ? <Spinner data-icon="inline-start" /> : null}
            {t("filters.showResults")}
          </Button>
        </div>
      </form>
    </EntryDialog>
  )
}
