import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { OnboardingProgress } from "@/modules/onboarding/@types"

type OnboardingProgressBarProps = {
  progress: OnboardingProgress
}

export function OnboardingProgressBar({ progress }: OnboardingProgressBarProps) {
  const t = useTranslations("onboarding")
  const total = progress.stages.length
  const currentIndex = progress.stages.findIndex((stage) => stage.key === progress.currentStage)
  const position = currentIndex === -1 ? total : currentIndex + 1
  const label = t("shell.progress", { current: position, total })

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="font-mono tracking-[0.16em] text-muted-foreground uppercase tabular-nums">{label}</span>
        {progress.currentStage ? (
          <span className="truncate font-medium text-foreground">{t(`stages.${progress.currentStage}`)}</span>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={position}
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {progress.stages.map((stage, index) => (
          <span
            key={stage.key}
            className={cn(
              "h-1 rounded-full bg-muted",
              stage.state === "completed" && "bg-brand",
              index === currentIndex && "bg-brand/40",
            )}
          />
        ))}
      </div>
    </div>
  )
}
