"use client"

import { SearchIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { FEED_QUERY_MAX_LENGTH, MINIMUM_SCORE_OPTIONS } from "@/modules/matching/constants/feed"
import { MATCH_OUTCOMES, OPPORTUNITY_USER_STATES } from "@/modules/matching/constants/matching"
import { toggleMember } from "@/modules/matching/hooks/feed-filters"
import type { useFeedFiltersDialog } from "@/modules/matching/hooks/use-feed-filters-dialog"
import { CountryFilterPicker } from "@/modules/matching/ui/components/country-filter-picker"
import { OPPORTUNITY_WORKPLACE_MODES } from "@/modules/opportunity-index/constants/opportunity"

const QUERY_ID = "feed-filter-query"
const COUNTRY_ID = "feed-filter-country"
const ONLY_NEW_ID = "feed-filter-only-new"

type ChoiceChipsProps<T extends string> = {
  label: string
  values: readonly T[]
  isSelected: (value: T) => boolean
  textOf: (value: T) => string
  onToggle: (value: T) => void
}

function ChoiceChips<T extends string>({ label, values, isSelected, textOf, onToggle }: ChoiceChipsProps<T>) {
  return (
    <fieldset className="flex flex-col gap-2 border-t py-4 first:border-t-0">
      <legend className="float-left mb-2 w-full text-sm font-semibold text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {values.map((value) => {
          const active = isSelected(value)
          return (
            <Button
              key={value}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={active}
              onClick={() => onToggle(value)}
              className={cn("h-8 rounded-md", active && "border-brand/40 bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand")}
            >
              {textOf(value)}
            </Button>
          )
        })}
      </div>
    </fieldset>
  )
}

type FeedFiltersDialogProps = ReturnType<typeof useFeedFiltersDialog>

export function FeedFiltersDialog({ open, changeOpen, draft, update, reset, onSubmit, isNavigating }: FeedFiltersDialogProps) {
  const t = useTranslations("matching")

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[88svh] flex-col gap-0 overflow-hidden rounded-md p-0 sm:max-w-xl"
      >
        <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="flex flex-col gap-0.5">
              <DialogTitle className="text-lg font-semibold">{t("filters.dialogTitle")}</DialogTitle>
              <DialogDescription className="text-xs">{t("filters.dialogDescription")}</DialogDescription>
            </div>
            <DialogClose
              render={<Button type="button" variant="ghost" size="icon" className="-mr-2 rounded-md" />}
              aria-label={t("filters.close")}
            >
              <XIcon aria-hidden />
            </DialogClose>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5">
            <div className="flex flex-col gap-2 py-4">
              <label htmlFor={QUERY_ID} className="text-sm font-semibold text-foreground">
                {t("filters.query")}
              </label>
              <InputGroup className="h-10 rounded-md">
                <InputGroupAddon>
                  <SearchIcon aria-hidden />
                </InputGroupAddon>
                <InputGroupInput
                  id={QUERY_ID}
                  type="search"
                  value={draft.query ?? ""}
                  maxLength={FEED_QUERY_MAX_LENGTH}
                  placeholder={t("filters.queryPlaceholder")}
                  onChange={(event) => update({ query: event.target.value })}
                />
              </InputGroup>
            </div>
            <ChoiceChips
              label={t("filters.outcome")}
              values={MATCH_OUTCOMES}
              isSelected={(value) => draft.outcomes.includes(value)}
              textOf={(value) => t(`outcomes.${value}`)}
              onToggle={(value) => update({ outcomes: toggleMember(draft.outcomes, value) })}
            />
            <ChoiceChips
              label={t("filters.state")}
              values={OPPORTUNITY_USER_STATES}
              isSelected={(value) => draft.states.includes(value)}
              textOf={(value) => t(`states.${value}`)}
              onToggle={(value) => update({ states: toggleMember(draft.states, value) })}
            />
            <ChoiceChips
              label={t("filters.workplaceMode")}
              values={OPPORTUNITY_WORKPLACE_MODES}
              isSelected={(value) => draft.workplaceModes.includes(value)}
              textOf={(value) => t(`workplaceModes.${value}`)}
              onToggle={(value) => update({ workplaceModes: toggleMember(draft.workplaceModes, value) })}
            />
            <ChoiceChips
              label={t("filters.minimumScore")}
              values={MINIMUM_SCORE_OPTIONS.map(String)}
              isSelected={(value) => Number(value) === draft.minimumScore}
              textOf={(value) =>
                value === "0" ? t("filters.minimumScoreAny") : t("filters.minimumScoreValue", { score: Number(value) })
              }
              onToggle={(value) => update({ minimumScore: Number(value) })}
            />
            <div className="flex flex-col gap-2 border-t py-4">
              <label htmlFor={COUNTRY_ID} className="text-sm font-semibold text-foreground">
                {t("filters.countries")}
              </label>
              <CountryFilterPicker
                id={COUNTRY_ID}
                selected={draft.countryCodes}
                onChange={(countryCodes) => update({ countryCodes })}
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t py-4">
              <label htmlFor={ONLY_NEW_ID} className="text-sm font-semibold text-foreground">
                {t("filters.onlyNew")}
              </label>
              <Switch id={ONLY_NEW_ID} checked={draft.onlyNew} onCheckedChange={(onlyNew) => update({ onlyNew })} />
            </div>
          </div>
          <div className="flex items-center gap-2 border-t px-5 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <Button type="button" variant="ghost" className="h-10 rounded-md" onClick={reset}>
              {t("filters.reset")}
            </Button>
            <DialogClose render={<Button type="button" variant="outline" className="ml-auto h-10 rounded-md" />}>
              {t("filters.cancel")}
            </DialogClose>
            <Button type="submit" className="h-10 rounded-md" disabled={isNavigating} aria-busy={isNavigating}>
              {t("filters.showResults")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
