"use client"

import { CheckIcon, CircleSlashIcon, MinusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { SearchRunRecord } from "@/modules/matching/@types"
import { searchRunStepsOf, type SearchRunStep, type SearchRunStepStatus } from "@/modules/matching/hooks/search-run-status"
import { useAnimatedNumber } from "@/modules/matching/hooks/use-animated-number"

const MARKER_CLASSES: Record<SearchRunStepStatus, string> = {
  done: "bg-brand text-white",
  active: "bg-brand/10 text-brand ring-2 ring-brand/40",
  pending: "bg-muted text-muted-foreground",
  skipped: "bg-muted text-muted-foreground",
  stopped: "bg-destructive/10 text-destructive",
}

function StepMarker({ status, index }: { status: SearchRunStepStatus; index: number }) {
  return (
    <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold", MARKER_CLASSES[status])} aria-hidden>
      {status === "done" ? <CheckIcon className="size-3.5" /> : null}
      {status === "active" ? <Spinner className="size-3.5" /> : null}
      {status === "skipped" ? <MinusIcon className="size-3.5" /> : null}
      {status === "stopped" ? <CircleSlashIcon className="size-3.5" /> : null}
      {status === "pending" ? index + 1 : null}
    </span>
  )
}

function useStepDetail(step: SearchRunStep, status: SearchRunStepStatus, counters: SearchRunRecord["counters"]) {
  const t = useTranslations("matching.run.steps")
  const dispatched = useAnimatedNumber(counters.sourcesDispatched)
  const fresh = useAnimatedNumber(counters.sourcesFresh)
  const candidates = useAnimatedNumber(counters.candidates)
  const evaluated = useAnimatedNumber(counters.evaluated)
  const reused = useAnimatedNumber(counters.reused)
  const analyses = useAnimatedNumber(counters.aiCalls + counters.aiCacheHits)
  if (status === "skipped") return t(`${step}.skipped`)
  if (status === "pending") return t(`${step}.pending`)
  if (step === "prepare") return t(status === "active" ? "prepare.active" : "prepare.done")
  if (step === "sources") return status === "active" ? t("sources.active") : t("sources.done", { dispatched, fresh })
  if (step === "scan") return t("scan.progress", { candidates, evaluated, reused })
  return t("analysis.progress", { count: analyses })
}

function StepRow({ step, status, index, last, counters }: { step: SearchRunStep; status: SearchRunStepStatus; index: number; last: boolean; counters: SearchRunRecord["counters"] }) {
  const t = useTranslations("matching.run.steps")
  const detail = useStepDetail(step, status, counters)

  return (
    <li className="relative flex gap-3 pb-5 last:pb-0" aria-current={status === "active" ? "step" : undefined}>
      {last ? null : (
        <span
          aria-hidden
          className={cn("absolute top-7 bottom-0 left-3.5 w-px -translate-x-1/2", status === "done" ? "bg-brand/50" : "bg-border")}
        />
      )}
      <StepMarker status={status} index={index} />
      <div className="flex min-w-0 flex-col gap-0.5 pt-1">
        <p className={cn("text-sm leading-tight font-semibold", status === "pending" || status === "skipped" ? "text-muted-foreground" : "text-foreground")}>
          {t(`${step}.label`)}
          <span className="sr-only"> · {t(`statuses.${status}`)}</span>
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">{detail}</p>
      </div>
    </li>
  )
}

export function SearchRunSteps({ run }: { run: Pick<SearchRunRecord, "state" | "trigger" | "counters"> }) {
  const t = useTranslations("matching.run.steps")
  const steps = searchRunStepsOf(run)

  return (
    <section aria-label={t("title")} className="flex flex-col gap-3">
      <h3 className="text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase">{t("title")}</h3>
      <ol className="flex flex-col">
        {steps.map(({ step, status }, index) => (
          <StepRow key={step} step={step} status={status} index={index} last={index === steps.length - 1} counters={run.counters} />
        ))}
      </ol>
    </section>
  )
}

export function SearchRunProgressBar({ run, className }: { run: Pick<SearchRunRecord, "state" | "trigger" | "counters">; className?: string }) {
  const steps = searchRunStepsOf(run)
  return (
    <div className={cn("flex gap-1", className)} aria-hidden>
      {steps.map(({ step, status }) => (
        <span key={step} className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
          <span
            className={cn(
              "block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none",
              status === "done" || status === "skipped" ? "w-full bg-brand" : status === "active" ? "w-1/2 animate-pulse bg-brand motion-reduce:animate-none" : "w-0",
            )}
          />
        </span>
      ))}
    </div>
  )
}

export function useActiveStepLabel(run: Pick<SearchRunRecord, "state" | "trigger" | "counters">) {
  const t = useTranslations("matching.run.steps")
  const active = searchRunStepsOf(run).find((entry) => entry.status === "active")
  return active ? t(`${active.step}.label`) : null
}
