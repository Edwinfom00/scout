import { CircleCheckIcon, CircleDotIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { CardReason, OpportunityCard } from "@/modules/matching/@types"
import { CHIP_CLASS } from "@/modules/matching/constants/feed"
import { confidenceLevelOf, relevanceOf, scoreBandOf } from "@/modules/matching/hooks/opportunity-display"
import { useSignalText } from "@/modules/matching/hooks/use-signal-text"
import { OutcomeBadge } from "@/modules/matching/ui/components/opportunity-badges"

const BAND_TONES = {
  strong: "text-brand",
  fair: "text-foreground",
  weak: "text-muted-foreground",
} as const

export function RelevanceScore({ score, size = "default" }: { score: number; size?: "default" | "lg" }) {
  const t = useTranslations("matching.match")
  const relevance = relevanceOf(score)
  return (
    <div className="flex flex-col items-center justify-center" title={t("relevanceHint")}>
      <span
        className={cn(
          "leading-none font-semibold tabular-nums",
          size === "lg" ? "text-4xl" : "text-2xl",
          BAND_TONES[scoreBandOf(relevance)],
        )}
        aria-hidden
      >
        {relevance}
      </span>
      <span className="mt-1 text-[0.6875rem] font-medium text-muted-foreground" aria-hidden>
        {t("relevance")}
      </span>
      <span className="sr-only">{t("relevanceLabel", { score: relevance })}</span>
    </div>
  )
}

function ReasonChips({ reasons, tone }: { reasons: readonly CardReason[]; tone: "positive" | "neutral" }) {
  const signalText = useSignalText()
  const Icon = tone === "positive" ? CircleCheckIcon : CircleDotIcon
  return reasons.map((reason, index) => (
    <li
      key={`${reason.code}-${reason.detail ?? ""}-${index}`}
      className={cn(
        CHIP_CLASS,
        tone === "positive" ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" : "bg-muted text-foreground",
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{signalText(reason)}</span>
    </li>
  ))
}

export function OpportunityMatchStrip({ match }: { match: OpportunityCard["match"] }) {
  const t = useTranslations("matching.match")
  return (
    <div className="flex gap-4 rounded-md bg-muted/50 p-3">
      <RelevanceScore score={match.score} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <OutcomeBadge outcome={match.outcome} />
          <span className="text-xs text-muted-foreground">{t(`confidenceLevels.${confidenceLevelOf(match.confidence)}`)}</span>
        </div>
        {match.topReasons.length > 0 ? (
          <div>
            <p className="sr-only">{t("reasons")}</p>
            <ul className="flex flex-wrap gap-1.5">
              <ReasonChips reasons={match.topReasons} tone="positive" />
            </ul>
          </div>
        ) : null}
        {match.topConcerns.length > 0 ? (
          <div>
            <p className="sr-only">{t("concerns")}</p>
            <ul className="flex flex-wrap gap-1.5">
              <ReasonChips reasons={match.topConcerns} tone="neutral" />
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function OpportunityMatchSummary({ match, className }: { match: OpportunityCard["match"]; className?: string }) {
  const relevance = relevanceOf(match.score)
  const leading = match.outcome === "eligible" ? match.topReasons[0] : (match.topConcerns[0] ?? match.topReasons[0])
  const tone = match.outcome === "eligible" || leading === match.topReasons[0] ? "positive" : "neutral"
  return (
    <div className={cn("flex min-w-0 items-center gap-2 rounded-md bg-muted/50 px-3 py-2", className)}>
      <span className={cn("text-lg leading-none font-semibold tabular-nums", BAND_TONES[scoreBandOf(relevance)])}>{relevance}</span>
      <OutcomeBadge outcome={match.outcome} />
      {leading ? (
        <ul className="flex min-w-0 flex-1">
          <ReasonChips reasons={[leading]} tone={tone} />
        </ul>
      ) : null}
    </div>
  )
}
