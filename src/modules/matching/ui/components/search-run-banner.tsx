"use client"

import { CircleAlertIcon, CircleCheckIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { blocksNewSearch } from "@/modules/matching/hooks/search-run-status"
import { elapsedSecondsOf, formatElapsed, useNow } from "@/modules/matching/hooks/use-now"
import { AnimatedCount } from "@/modules/matching/ui/components/animated-count"
import { useOpportunitiesWorkspace } from "@/modules/matching/ui/components/opportunities-workspace"
import { SearchRunProgressBar, useActiveStepLabel } from "@/modules/matching/ui/components/search-run-steps"
import type { SearchRunRecord } from "@/modules/matching/@types"

function RunningBanner({ run, onOpen }: { run: SearchRunRecord; onOpen: () => void }) {
  const t = useTranslations("matching.run")
  const now = useNow(true)
  const step = useActiveStepLabel(run)

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
          <Spinner className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{t("bannerRunning")}</p>
          <p className="truncate text-xs text-muted-foreground tabular-nums" suppressHydrationWarning>
            {step}
            {" · "}
            {formatElapsed(elapsedSecondsOf(run.startedAt ?? run.createdAt, now))}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-md" aria-haspopup="dialog" onClick={onOpen}>
          {t("showDetails")}
        </Button>
      </div>
      <SearchRunProgressBar run={run} />
      <dl className="grid grid-cols-3 gap-2 text-center">
        {(["candidates", "evaluated", "newMatches"] as const).map((field) => (
          <div key={field} className="flex flex-col rounded-md bg-muted/40 px-2 py-1.5">
            <dd className="order-first text-base leading-tight font-semibold text-foreground tabular-nums">
              <AnimatedCount value={run.counters[field]} />
            </dd>
            <dt className="truncate text-[0.6875rem] text-muted-foreground">{t(`counters.${field}`)}</dt>
          </div>
        ))}
      </dl>
    </div>
  )
}

function FinishedBanner({ run, onOpen, onDismiss }: { run: SearchRunRecord; onOpen: () => void; onDismiss: () => void }) {
  const t = useTranslations("matching.run")
  const succeeded = run.state === "completed" || run.state === "partial"
  const Icon = succeeded ? CircleCheckIcon : CircleAlertIcon

  return (
    <div className="flex items-center gap-3 p-3 pl-4">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md",
          succeeded ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
        )}
        aria-hidden
      >
        <Icon className="size-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{t(`states.${run.state}`)}</p>
        <p className="truncate text-xs text-muted-foreground">{t("bannerFinished", { newMatches: run.counters.newMatches, evaluated: run.counters.evaluated })}</p>
      </div>
      <Button type="button" variant="ghost" size="sm" className="shrink-0 rounded-md" aria-haspopup="dialog" onClick={onOpen}>
        {t("showDetails")}
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 rounded-md text-muted-foreground" aria-label={t("dismiss")} onClick={onDismiss}>
        <XIcon aria-hidden />
      </Button>
    </div>
  )
}

export function SearchRunBanner() {
  const t = useTranslations("matching.run")
  const { search, openPanel } = useOpportunitiesWorkspace()
  const { run } = search
  const running = blocksNewSearch(run)
  const open = () => openPanel("run")

  return (
    <>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {run && (running || search.justFinished) ? t("announce", { state: t(`states.${run.state}`) }) : null}
      </div>
      {run && running ? (
        <section aria-label={t("title")} className={`${CARD_CLASS} overflow-hidden`}>
          <RunningBanner run={run} onOpen={open} />
        </section>
      ) : null}
      {run && !running && search.justFinished ? (
        <section aria-label={t("title")} className={CARD_CLASS}>
          <FinishedBanner run={run} onOpen={open} onDismiss={search.dismissFinished} />
        </section>
      ) : null}
    </>
  )
}
