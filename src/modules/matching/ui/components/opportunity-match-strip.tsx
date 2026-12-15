import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { CardReason, OpportunityCard } from "@/modules/matching/@types"
import { confidenceLevelOf, relevanceOf, scoreBandOf } from "@/modules/matching/hooks/opportunity-display"
import { useSignalText } from "@/modules/matching/hooks/use-signal-text"
import { OutcomeBadge } from "@/modules/matching/ui/components/opportunity-badges"

const BAND_TONES = {
  strong: "text-brand",
  fair: "text-amber-600 dark:text-amber-400",
  weak: "text-muted-foreground",
} as const

const RING_SIZES = {
  sm: { box: 44, stroke: 4, text: "text-sm" },
  default: { box: 60, stroke: 5, text: "text-lg" },
  lg: { box: 88, stroke: 6, text: "text-2xl" },
} as const

type RingSize = keyof typeof RING_SIZES

export function ScoreRing({ score, size = "default", className }: { score: number; size?: RingSize; className?: string }) {
  const relevance = relevanceOf(score)
  const { box, stroke, text } = RING_SIZES[size]
  const radius = (box - stroke) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center", BAND_TONES[scoreBandOf(relevance)], className)}
      style={{ width: box, height: box }}
    >
      <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} className="-rotate-90">
        <circle cx={box / 2} cy={box / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={box / 2}
          cy={box / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - relevance / 100)}
        />
      </svg>
      <span className={cn("absolute leading-none font-semibold tabular-nums", text)}>{relevance}</span>
    </span>
  )
}

export function RelevanceScore({ score, size = "default" }: { score: number; size?: "default" | "lg" }) {
  const t = useTranslations("matching.match")
  return (
    <div className="flex flex-col items-center justify-center gap-1.5" title={t("relevanceHint")}>
      <ScoreRing score={score} size={size} />
      <span className="text-[0.6875rem] font-medium text-muted-foreground" aria-hidden>
        {t("relevance")}
      </span>
      <span className="sr-only">{t("relevanceLabel", { score: relevanceOf(score) })}</span>
    </div>
  )
}

function ReasonList({ reasons, tone }: { reasons: readonly CardReason[]; tone: "positive" | "neutral" }) {
  const signalText = useSignalText()
  const Icon = tone === "positive" ? CircleCheckIcon : CircleAlertIcon
  return reasons.map((reason, index) => (
    <li key={`${reason.code}-${reason.detail ?? ""}-${index}`} className="flex min-w-0 items-start gap-2 text-sm text-foreground">
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "positive" ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
        )}
        aria-hidden
      />
      <span className="min-w-0">{signalText(reason)}</span>
    </li>
  ))
}

export function OpportunityMatchStrip({ match }: { match: OpportunityCard["match"] }) {
  const t = useTranslations("matching.match")
  const hasReasons = match.topReasons.length > 0
  const hasConcerns = match.topConcerns.length > 0
  return (
    <section className="flex gap-4 rounded-lg border bg-muted/30 p-4">
      <RelevanceScore score={match.score} />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <OutcomeBadge outcome={match.outcome} />
          <span className="text-xs text-muted-foreground">{t(`confidenceLevels.${confidenceLevelOf(match.confidence)}`)}</span>
        </div>
        {hasReasons ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("reasons")}</p>
            <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
              <ReasonList reasons={match.topReasons} tone="positive" />
            </ul>
          </div>
        ) : null}
        {hasConcerns ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("concerns")}</p>
            <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
              <ReasonList reasons={match.topConcerns} tone="neutral" />
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  )
}

export function OpportunityMatchSummary({ match, className }: { match: OpportunityCard["match"]; className?: string }) {
  const t = useTranslations("matching.match")
  const leading = match.outcome === "eligible" ? match.topReasons[0] : (match.topConcerns[0] ?? match.topReasons[0])
  const tone = match.outcome === "eligible" || leading === match.topReasons[0] ? "positive" : "neutral"
  return (
    <div className={cn("flex min-w-0 items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2", className)}>
      <ScoreRing score={match.score} size="sm" />
      <span className="sr-only">{t("relevanceLabel", { score: relevanceOf(match.score) })}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div>
          <OutcomeBadge outcome={match.outcome} />
        </div>
        {leading ? (
          <ul className="flex min-w-0">
            <ReasonList reasons={[leading]} tone={tone} />
          </ul>
        ) : null}
      </div>
    </div>
  )
}
