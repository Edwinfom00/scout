import { CheckIcon, LockIcon, RotateCcwIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { OnboardingProgress, OnboardingStage } from "@/modules/onboarding/@types"
import { stageStatusOf, type StageStatus } from "@/modules/onboarding/ui/components/stage-status"

type OnboardingRailProps = {
  progress: OnboardingProgress
}

function StageMarker({ status, number }: { status: StageStatus; number: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-1 flex size-6 shrink-0 items-center justify-center rounded-full border bg-background font-mono text-[10px] tabular-nums transition-colors",
        status === "completed" && "border-brand bg-brand text-white",
        status === "current" && "border-brand text-brand ring-4 ring-brand/15",
        status === "invalidated" && "border-amber-500 text-amber-600 dark:text-amber-400",
        (status === "upcoming" || status === "unavailable") && "text-muted-foreground",
      )}
    >
      {status === "completed" ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
      {status === "invalidated" ? <RotateCcwIcon className="size-3" /> : null}
      {status !== "completed" && status !== "invalidated" ? String(number).padStart(2, "0") : null}
    </span>
  )
}

function RailItem({
  stage,
  index,
  isLast,
  currentStage,
}: {
  stage: OnboardingStage
  index: number
  isLast: boolean
  currentStage: OnboardingProgress["currentStage"]
}) {
  const t = useTranslations("onboarding")
  const status = stageStatusOf(stage, currentStage)
  const isCurrent = status === "current"

  return (
    <li aria-current={isCurrent ? "step" : undefined} className="relative flex gap-3 pb-5 last:pb-0">
      {isLast ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-6 bottom-0 left-3 w-px -translate-x-1/2",
            status === "completed" ? "bg-brand/40" : "bg-border",
          )}
        />
      )}
      <StageMarker status={status} number={index + 1} />
      <div className="flex min-w-0 flex-1 items-start justify-between gap-2 pt-0.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span
            className={cn(
              "truncate text-sm leading-5",
              isCurrent ? "font-medium text-foreground" : "text-muted-foreground",
              status === "completed" && "text-foreground/80",
            )}
          >
            {t(`stages.${stage.key}`)}
          </span>
          {isCurrent || status === "invalidated" ? (
            <span className="text-xs text-muted-foreground">{t(`stageStatus.${status}`)}</span>
          ) : (
            <span className="sr-only">{t(`stageStatus.${status}`)}</span>
          )}
        </div>
        {status === "unavailable" ? (
          <LockIcon aria-hidden="true" className="mt-1 size-3 shrink-0 text-muted-foreground/60" />
        ) : null}
      </div>
    </li>
  )
}

export function OnboardingRail({ progress }: OnboardingRailProps) {
  const t = useTranslations("onboarding.shell")
  const total = progress.stages.length

  return (
    <nav aria-label={t("railLabel")} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
          {t("railLabel")}
        </p>
        <p className="text-xs text-pretty text-muted-foreground">{t("railDescription", { total })}</p>
      </div>
      <ol className="flex flex-col">
        {progress.stages.map((stage, index) => (
          <RailItem
            key={stage.key}
            stage={stage}
            index={index}
            isLast={index === total - 1}
            currentStage={progress.currentStage}
          />
        ))}
      </ol>
    </nav>
  )
}
