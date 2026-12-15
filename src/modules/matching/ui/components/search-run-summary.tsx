import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CircleSlashIcon,
  CircleXIcon,
  ClockIcon,
  LoaderCircleIcon,
  PauseCircleIcon,
  RefreshCwIcon,
  type LucideIcon,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { SearchRunRecord, SearchRunState } from "@/modules/matching/@types"
import { CHIP_CLASS, FOLLOW_UP_DELAY_MINUTES } from "@/modules/matching/constants/feed"
import { AnimatedCount } from "@/modules/matching/ui/components/animated-count"
import { expectedStartOf, expectsFollowUp, isRunActive, isWaitingAutomaticRun } from "@/modules/matching/hooks/search-run-status"

const STATE_STYLES: Record<SearchRunState, { icon: LucideIcon; tile: string; badge: string }> = {
  queued: { icon: ClockIcon, tile: "bg-muted text-muted-foreground", badge: "bg-muted text-foreground" },
  running: { icon: LoaderCircleIcon, tile: "bg-brand/10 text-brand", badge: "bg-brand/10 text-brand" },
  completed: {
    icon: CircleCheckIcon,
    tile: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    badge: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  },
  partial: {
    icon: CircleDashedIcon,
    tile: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    badge: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
  failed: { icon: CircleXIcon, tile: "bg-destructive/10 text-destructive", badge: "bg-destructive/10 text-destructive" },
  cancelled: { icon: CircleSlashIcon, tile: "bg-muted text-muted-foreground", badge: "bg-muted text-muted-foreground" },
  budget_paused: {
    icon: PauseCircleIcon,
    tile: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    badge: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
}

const COUNTERS = [
  ["candidates", "candidates"],
  ["evaluated", "evaluated"],
  ["reused", "reused"],
  ["newMatches", "newMatches"],
  ["sourcesDispatched", "sourcesRefreshing"],
] as const

export function SearchRunStateBadge({ state }: { state: SearchRunState }) {
  const t = useTranslations("matching.run.states")
  return <Badge className={cn("h-5 rounded-md", STATE_STYLES[state].badge)}>{t(state)}</Badge>
}

type SearchRunSummaryProps = {
  run: SearchRunRecord
  now: Date
  title?: string
  actions?: React.ReactNode
}

export function SearchRunSummary({ run, now, title, actions }: SearchRunSummaryProps) {
  const t = useTranslations("matching.run")
  const format = useFormatter()
  const waiting = isWaitingAutomaticRun(run)
  const active = isRunActive(run) && !waiting
  const style = STATE_STYLES[run.state]
  const Icon = style.icon
  const moment = run.completedAt ?? run.startedAt ?? run.createdAt
  const momentText = waiting
    ? t("startsAround", { time: format.dateTime(expectedStartOf(run), { timeStyle: "short" }) })
    : run.completedAt
      ? t("finished", { time: format.relativeTime(moment, now) })
      : t("started", { time: format.relativeTime(moment, now) })

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", style.tile)} aria-hidden>
          <Icon className={cn("size-4.5", run.state === "running" && "animate-spin motion-reduce:animate-none")} />
        </span>
        <div className="min-w-0 flex-1">
          {title ? <p className="text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase">{title}</p> : null}
          <p className="truncate text-sm font-semibold text-foreground">{waiting ? t("followUpScheduled") : t(`states.${run.state}`)}</p>
          <p className="truncate text-xs text-muted-foreground">
            {t(`triggers.${run.trigger}`)}
            {" · "}
            <time dateTime={(waiting ? expectedStartOf(run) : moment).toISOString()} title={format.dateTime(moment, { dateStyle: "long", timeStyle: "short" })}>
              {momentText}
            </time>
          </p>
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
      </div>
      {active ? (
        <div className="h-1 overflow-hidden rounded-md bg-muted" aria-hidden>
          <div className="h-full w-1/3 animate-run-progress rounded-md bg-brand motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-40" />
        </div>
      ) : null}
      <dl className="grid grid-cols-3 overflow-hidden rounded-md ring-1 ring-foreground/10 sm:grid-cols-5">
        {COUNTERS.map(([field, label]) => (
          <div
            key={field}
            className="flex flex-col items-center gap-0.5 border-foreground/10 px-2 py-2.5 text-center not-last:border-r max-sm:nth-[3]:border-r-0 max-sm:nth-[n+4]:border-t"
          >
            <dd className="order-first text-base leading-none font-semibold text-foreground tabular-nums">
              <AnimatedCount value={run.counters[field]} />
            </dd>
            <dt className="text-[0.6875rem] leading-tight text-muted-foreground">{t(`counters.${label}`)}</dt>
          </div>
        ))}
      </dl>
      {run.terms.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{t("termsLabel")}</span>
          {run.terms.map((term) => (
            <span key={term} className={cn(CHIP_CLASS, "bg-muted text-foreground")}>
              {term}
            </span>
          ))}
        </div>
      ) : null}
      {run.failure ? (
        <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-xs text-foreground">
          <CircleAlertIcon className="mt-px size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          {t(`failures.${run.failure}`)}
        </p>
      ) : null}
      {expectsFollowUp(run) && !active ? (
        <p className="flex items-start gap-2 rounded-md bg-brand/5 px-3 py-2 text-xs text-foreground">
          <RefreshCwIcon className="mt-px size-3.5 shrink-0 text-brand" aria-hidden />
          {t("followUp", { minutes: FOLLOW_UP_DELAY_MINUTES })}
        </p>
      ) : null}
    </div>
  )
}
