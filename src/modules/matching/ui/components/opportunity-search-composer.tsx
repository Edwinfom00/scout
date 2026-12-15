"use client"

import { useState } from "react"
import { ChevronDownIcon, EyeIcon, HistoryIcon, RotateCcwIcon, SearchIcon, SquareIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type { SearchRunRecord } from "@/modules/matching/@types"
import { CARD_CLASS, SEARCH_FORM_MESSAGES } from "@/modules/matching/constants/feed"
import { blocksNewSearch, canCancel, canResume, isRunActive, isWaitingAutomaticRun } from "@/modules/matching/hooks/search-run-status"
import { useOpportunitySearch } from "@/modules/matching/hooks/use-opportunity-search"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { SearchPlanPreview } from "@/modules/matching/ui/components/search-plan-preview"
import { SearchRunSummary } from "@/modules/matching/ui/components/search-run-summary"

const TERMS_ID = "search-extra-terms"
const TERMS_HINT_ID = "search-extra-terms-hint"

type ValidationKey = keyof typeof SEARCH_FORM_MESSAGES

function isValidationKey(value: string | undefined): value is ValidationKey {
  return value !== undefined && value in SEARCH_FORM_MESSAGES
}

const COMPOSER_ACTION_CLASS = "h-10 min-w-0 flex-1 rounded-md px-2 text-muted-foreground hover:text-foreground"

function RunControls({ search }: { search: ReturnType<typeof useOpportunitySearch> }) {
  const t = useTranslations("matching.run")
  const { run } = search
  if (canCancel(run))
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 rounded-md"
        disabled={search.isChanging}
        aria-busy={search.isChanging}
        onClick={search.cancel}
      >
        {search.isChanging ? <Spinner data-icon="inline-start" /> : <SquareIcon data-icon="inline-start" aria-hidden />}
        {search.isChanging ? t("cancelling") : t("cancel")}
      </Button>
    )
  if (canResume(run))
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 rounded-md"
        disabled={search.isChanging}
        aria-busy={search.isChanging}
        onClick={search.resume}
      >
        {search.isChanging ? <Spinner data-icon="inline-start" /> : <RotateCcwIcon data-icon="inline-start" aria-hidden />}
        {search.isChanging ? t("resuming") : t("resume")}
      </Button>
    )
  return null
}

const RUN_DETAILS_ID = "latest-search-details"

function RunToggle({ run, expanded, onToggle, now }: { run: SearchRunRecord; expanded: boolean; onToggle: () => void; now: Date }) {
  const t = useTranslations("matching.run")
  const format = useFormatter()
  const moment = run.completedAt ?? run.startedAt ?? run.createdAt
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={RUN_DETAILS_ID}
      onClick={onToggle}
      className="flex items-center gap-2 rounded-md bg-muted/40 px-3 py-2 text-left text-xs outline-none ring-1 ring-foreground/5 focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
    >
      {isRunActive(run) && !isWaitingAutomaticRun(run) ? <Spinner className="size-3" aria-hidden /> : null}
      <span className="min-w-0 flex-1 truncate">
        <span className="font-semibold text-foreground">{isWaitingAutomaticRun(run) ? t("followUpScheduled") : t(`states.${run.state}`)}</span>
        <span className="text-muted-foreground"> · {format.relativeTime(moment, now)}</span>
      </span>
      <span className="shrink-0 text-muted-foreground">{expanded ? t("hideDetails") : t("showDetails")}</span>
      <ChevronDownIcon className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", expanded && "rotate-180")} aria-hidden />
    </button>
  )
}

export function OpportunitySearchComposer({ latestRun, now }: { latestRun: SearchRunRecord | null; now: Date }) {
  const t = useTranslations("matching")
  const search = useOpportunitySearch({ latestRun })
  const { form, onSubmit, isPending, formError, run } = search
  const termsError = form.formState.errors.terms?.message
  const active = blocksNewSearch(run)
  const [runExpanded, setRunExpanded] = useState(false)

  return (
    <section aria-labelledby="opportunity-search-title" className={`${CARD_CLASS} flex flex-col gap-3 px-3 pt-3 pb-1.5 sm:px-4 sm:pt-4 sm:pb-2`}>
      <h2 id="opportunity-search-title" className="sr-only">
        {t("search.title")}
      </h2>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2">
        <MatchingErrorMessage error={formError} />
        <div className="flex items-center gap-3">
          <span className="hidden size-12 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand sm:flex" aria-hidden>
            <SearchIcon className="size-5" />
          </span>
          <InputGroup className="h-12 min-w-0 flex-1 rounded-md" data-invalid={Boolean(termsError)}>
            <label htmlFor={TERMS_ID} className="sr-only">
              {t("search.terms")}
            </label>
            <InputGroupInput
              id={TERMS_ID}
              autoComplete="off"
              className="text-sm"
              placeholder={t("search.composerPlaceholder")}
              aria-invalid={Boolean(termsError)}
              aria-describedby={TERMS_HINT_ID}
              disabled={isPending}
              {...form.register("terms")}
            />
            <InputGroupAddon align="inline-end">
              <Button
                type="submit"
                className="h-9 rounded-md max-sm:w-9 max-sm:px-0"
                disabled={isPending || active}
                aria-busy={isPending}
              >
                {isPending ? <Spinner data-icon="inline-start" /> : <SearchIcon data-icon="inline-start" className="sm:hidden" aria-hidden />}
                <span className="max-sm:sr-only">{isPending ? t("search.submitting") : t("search.submit")}</span>
              </Button>
            </InputGroupAddon>
          </InputGroup>
        </div>
        <p id={TERMS_HINT_ID} className="text-xs text-muted-foreground max-sm:sr-only sm:pl-15">
          {t("search.termsHint")}
        </p>
        <FieldError className="sm:pl-15">{isValidationKey(termsError) ? t(`search.validation.${termsError}`) : null}</FieldError>
      </form>
      <MatchingErrorMessage error={search.previewError} />
      {search.preview ? <SearchPlanPreview preview={search.preview} now={now} onClose={search.closePreview} /> : null}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {run ? t("run.announce", { state: t(`run.states.${run.state}`) }) : null}
      </div>
      {run ? <RunToggle run={run} expanded={runExpanded} onToggle={() => setRunExpanded((value) => !value)} now={now} /> : null}
      {run ? (
        <div
          id={RUN_DETAILS_ID}
          className={cn("flex flex-col gap-3 rounded-md bg-muted/40 p-3 ring-1 ring-foreground/5", !runExpanded && "max-md:hidden")}
        >
          <SearchRunSummary run={run} now={now} title={t("run.title")} actions={<RunControls search={search} />} />
          {search.pollingStopped ? <p className="text-xs text-foreground">{t("run.pollingStopped")}</p> : null}
          <MatchingErrorMessage error={search.runError} />
        </div>
      ) : null}
      <div className="flex items-center gap-1 border-t pt-1">
        <Button
          type="button"
          variant="ghost"
          className={COMPOSER_ACTION_CLASS}
          disabled={search.isPreviewing}
          aria-busy={search.isPreviewing}
          onClick={search.loadPreview}
        >
          {search.isPreviewing ? <Spinner data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" className="text-brand" aria-hidden />}
          <span className="truncate sm:hidden">{t("search.previewCompact")}</span>
          <span className="truncate max-sm:hidden">{search.isPreviewing ? t("search.previewing") : t("search.previewShort")}</span>
        </Button>
        <Button
          variant="ghost"
          className={COMPOSER_ACTION_CLASS}
          nativeButton={false}
          render={<Link href={WORKSPACE_ROUTES.searchHistory} />}
        >
          <HistoryIcon data-icon="inline-start" className="text-brand" aria-hidden />
          <span className="truncate sm:hidden">{t("search.historyCompact")}</span>
          <span className="truncate max-sm:hidden">{t("search.historyLink")}</span>
        </Button>
      </div>
    </section>
  )
}
