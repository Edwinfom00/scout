"use client"

import { EyeIcon, HistoryIcon, RotateCcwIcon, SearchIcon, SquareIcon, TimerIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { blocksNewSearch, canCancel, canResume, isWaitingAutomaticRun } from "@/modules/matching/hooks/search-run-status"
import { elapsedSecondsOf, formatElapsed, useNow } from "@/modules/matching/hooks/use-now"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { useOpportunitiesWorkspace } from "@/modules/matching/ui/components/opportunities-workspace"
import { SearchPlanPreview } from "@/modules/matching/ui/components/search-plan-preview"
import { SearchRunSteps } from "@/modules/matching/ui/components/search-run-steps"
import { SearchRunSummary } from "@/modules/matching/ui/components/search-run-summary"
import { WorkspacePanelDialog } from "@/modules/matching/ui/components/workspace-panel-dialog"

function RunControls() {
  const t = useTranslations("matching.run")
  const { search } = useOpportunitiesWorkspace()
  const { run } = search
  if (canCancel(run))
    return (
      <Button type="button" variant="outline" size="sm" className="rounded-md" disabled={search.isChanging} aria-busy={search.isChanging} onClick={search.cancel}>
        {search.isChanging ? <Spinner data-icon="inline-start" /> : <SquareIcon data-icon="inline-start" aria-hidden />}
        {search.isChanging ? t("cancelling") : t("cancel")}
      </Button>
    )
  if (canResume(run))
    return (
      <Button type="button" variant="outline" size="sm" className="rounded-md" disabled={search.isChanging} aria-busy={search.isChanging} onClick={search.resume}>
        {search.isChanging ? <Spinner data-icon="inline-start" /> : <RotateCcwIcon data-icon="inline-start" aria-hidden />}
        {search.isChanging ? t("resuming") : t("resume")}
      </Button>
    )
  return null
}

export function StartSearchButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const t = useTranslations("matching.search")
  const { search } = useOpportunitiesWorkspace()
  const running = blocksNewSearch(search.run)
  const busy = search.isStarting || running

  return (
    <Button type="button" size="sm" className={className} disabled={busy} aria-busy={busy} onClick={search.start}>
      {busy ? <Spinner data-icon="inline-start" /> : <SearchIcon data-icon="inline-start" aria-hidden />}
      <span className={compact ? "max-sm:sr-only" : undefined}>{running ? t("running") : search.isStarting ? t("submitting") : t("submit")}</span>
    </Button>
  )
}

function ElapsedBadge({ since }: { since: Date }) {
  const t = useTranslations("matching.run")
  const now = useNow(true)
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-2 py-1 text-xs font-medium text-brand tabular-nums" suppressHydrationWarning>
      <TimerIcon className="size-3.5" aria-hidden />
      <span className="sr-only">{t("elapsed")}</span>
      {formatElapsed(elapsedSecondsOf(since, now))}
    </span>
  )
}

export function SearchRunDialog() {
  const t = useTranslations("matching")
  const { search, latestRunError } = useOpportunitiesWorkspace()
  const { run } = search
  const running = blocksNewSearch(run)
  const now = useNow(running)

  return (
    <WorkspacePanelDialog
      panel="run"
      title={t("run.title")}
      description={t("run.dialogDescription")}
      icon={<HistoryIcon />}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-md border text-muted-foreground"
            disabled={search.isPreviewing}
            aria-busy={search.isPreviewing}
            onClick={search.preview ? search.closePreview : search.loadPreview}
          >
            {search.isPreviewing ? <Spinner data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" className="text-brand" aria-hidden />}
            {search.preview ? t("search.previewHide") : t("search.previewShort")}
          </Button>
          <Button variant="ghost" size="sm" className="rounded-md text-muted-foreground max-sm:hidden" nativeButton={false} render={<Link href={WORKSPACE_ROUTES.searchHistory} />}>
            {t("search.historyLink")}
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <RunControls />
            <StartSearchButton className="rounded-md max-sm:h-9" />
          </div>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <MatchingErrorMessage error={search.startError} />
        <MatchingErrorMessage error={latestRunError} />
        <MatchingErrorMessage error={search.previewError} />
        {search.preview ? <SearchPlanPreview preview={search.preview} now={now} onClose={search.closePreview} /> : null}
        {run ? (
          <>
            <div className="rounded-md bg-muted/40 p-3 ring-1 ring-foreground/5">
              <SearchRunSummary
                run={run}
                now={now}
                actions={running && !isWaitingAutomaticRun(run) ? <ElapsedBadge since={run.startedAt ?? run.createdAt} /> : null}
              />
            </div>
            <SearchRunSteps run={run} />
            {search.pollingStopped ? <p className="text-xs text-foreground">{t("run.pollingStopped")}</p> : null}
            <MatchingErrorMessage error={search.runError} />
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-md bg-muted/40 px-6 py-10 text-center ring-1 ring-foreground/5">
            <span className="flex size-10 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
              <SearchIcon className="size-5" />
            </span>
            <p className="text-sm font-semibold text-foreground">{t("run.none")}</p>
            <p className="max-w-sm text-xs text-muted-foreground">{t("search.description")}</p>
          </div>
        )}
      </div>
    </WorkspacePanelDialog>
  )
}
