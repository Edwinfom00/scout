import { CircleCheckIcon, CircleDotIcon, CircleMinusIcon, QuoteIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { MatchEvaluation, MatchSignal, OpportunityDetail } from "@/modules/matching/@types"
import { CARD_CLASS, CHIP_CLASS } from "@/modules/matching/constants/feed"
import { SCORE_COMPONENTS } from "@/modules/matching/constants/matching"
import { componentDisplayOf, confidenceLevelOf } from "@/modules/matching/hooks/opportunity-display"
import { useSignalText } from "@/modules/matching/hooks/use-signal-text"
import { OutcomeBadge } from "@/modules/matching/ui/components/opportunity-badges"
import { RelevanceScore } from "@/modules/matching/ui/components/opportunity-match-strip"

function ComponentRows({ evaluation }: { evaluation: MatchEvaluation }) {
  const t = useTranslations("matching.detail")
  return (
    <ul className="flex flex-col gap-2.5">
      {SCORE_COMPONENTS.map((key) => {
        const display = componentDisplayOf(evaluation.components[key])
        return (
          <li key={key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                {t(`components.${key}`)}
                <span className="ml-1.5 font-normal text-muted-foreground">{t("weight", { weight: display.weight })}</span>
              </span>
              <span className={cn("tabular-nums", display.state === "unknown" ? "text-muted-foreground italic" : "text-foreground")}>
                {display.state === "unknown" ? t("unknown") : t("componentScore", { score: display.percent })}
              </span>
            </div>
            {display.state === "known" ? (
              <div className="h-1.5 overflow-hidden rounded-md bg-muted" aria-hidden>
                <div className="h-full bg-brand" style={{ width: `${display.percent}%` }} />
              </div>
            ) : (
              <div className="h-1.5 rounded-md border border-dashed border-border" aria-hidden />
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function MatchExplanationCard({ detail }: { detail: OpportunityDetail }) {
  const t = useTranslations("matching")
  const format = useFormatter()
  const evaluation = detail.evaluation
  const hasUnknown = SCORE_COMPONENTS.some((key) => evaluation.components[key].score === null)

  return (
    <section aria-labelledby="match-why-title" className={`${CARD_CLASS} flex flex-col gap-4 p-4`}>
      <h2 id="match-why-title" className="text-sm font-semibold text-foreground">
        {t("detail.why")}
      </h2>
      <div className="flex items-center gap-4">
        <RelevanceScore score={detail.match.score} size="lg" />
        <div className="flex flex-col gap-1.5">
          <OutcomeBadge outcome={evaluation.outcome} />
          <span className="text-xs text-muted-foreground">{t(`match.confidenceLevels.${confidenceLevelOf(evaluation.confidence)}`)}</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("match.relevanceHint")}</p>
      <ComponentRows evaluation={evaluation} />
      {hasUnknown ? <p className="text-xs text-muted-foreground">{t("detail.unknownHint")}</p> : null}
      {evaluation.feedbackAdjustment !== 0 ? (
        <p className="text-xs text-foreground">
          {t("detail.adjustment", { value: evaluation.feedbackAdjustment > 0 ? `+${evaluation.feedbackAdjustment}` : `${evaluation.feedbackAdjustment}` })}
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {t("detail.evaluated", { date: format.dateTime(detail.match.evaluatedAt, { dateStyle: "medium", timeStyle: "short" }) })}
      </p>
    </section>
  )
}

type Tone = "positive" | "negative" | "neutral" | "warning"

const TONE_ICONS = {
  positive: CircleCheckIcon,
  negative: CircleMinusIcon,
  neutral: CircleDotIcon,
  warning: TriangleAlertIcon,
} as const

const TONE_CLASSES: Record<Tone, string> = {
  positive: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  negative: "bg-destructive/10 text-destructive",
  neutral: "bg-muted text-foreground",
  warning: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
}

function SignalGroup({ title, signals, tone }: { title: string; signals: readonly MatchSignal[]; tone: Tone }) {
  const t = useTranslations("matching.detail")
  const signalText = useSignalText()
  const Icon = TONE_ICONS[tone]
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {signals.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {signals.map((signal, index) => (
            <li key={`${signal.code}-${signal.detail ?? ""}-${index}`} className={cn(CHIP_CLASS, TONE_CLASSES[tone])}>
              <Icon className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{signalText(signal)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{t("none")}</p>
      )}
    </div>
  )
}

export function MatchSignalsCard({ evaluation }: { evaluation: MatchEvaluation }) {
  const t = useTranslations("matching.detail")
  const quoted = evaluation.evidence.filter((item) => item.kind !== "semantic")

  return (
    <section aria-labelledby="match-signals-title" className={`${CARD_CLASS} flex flex-col gap-4 p-4`}>
      <h2 id="match-signals-title" className="text-sm font-semibold text-foreground">
        {t("signalsTitle")}
      </h2>
      <SignalGroup title={t("positives")} signals={evaluation.positives} tone="positive" />
      <SignalGroup
        title={t("missing")}
        signals={evaluation.missingRequirements.map((skill) => ({ code: "missing_requirement", detail: skill }))}
        tone="neutral"
      />
      <SignalGroup title={t("mismatches")} signals={evaluation.mismatches} tone="negative" />
      <SignalGroup title={t("review")} signals={evaluation.reviewConditions} tone="warning" />
      <SignalGroup title={t("concerns")} signals={evaluation.concerns} tone="neutral" />
      {quoted.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">{t("evidence")}</h3>
          <ul className="flex flex-col gap-2">
            {quoted.map((item, index) => (
              <li key={`${item.label}-${index}`} className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-foreground">{item.label}</span>
                <blockquote className="border-l-2 border-border pl-2 text-xs text-muted-foreground">{item.excerpt}</blockquote>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

export function SemanticAnalysisCard({ evaluation }: { evaluation: MatchEvaluation }) {
  const t = useTranslations("matching.detail.ai")
  const semantic = evaluation.semantic
  if (semantic === null) return null

  return (
    <section aria-labelledby="match-ai-title" className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
          <SparklesIcon className="size-4" />
        </span>
        <h2 id="match-ai-title" className="text-sm font-semibold text-foreground">
          {t("title")}
        </h2>
      </div>
      <p className="text-xs text-muted-foreground">{t("description")}</p>
      <p className="text-sm text-foreground">{t("relevance", { score: Math.round(semantic.roleRelevance * 100) })}</p>
      {semantic.transferableSkills.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">{t("transferable")}</h3>
          <ul className="flex flex-wrap gap-1.5">
            {semantic.transferableSkills.map((skill) => (
              <li key={skill} className={cn(CHIP_CLASS, "bg-muted text-foreground")}>
                {skill}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {semantic.concerns.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">{t("concerns")}</h3>
          <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-foreground">
            {semantic.concerns.map((concern) => (
              <li key={concern}>{concern}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {semantic.quotes.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">{t("quotes")}</h3>
          <ul className="flex flex-col gap-2">
            {semantic.quotes.map((quote) => (
              <li key={quote} className="flex gap-2 text-xs text-muted-foreground">
                <QuoteIcon className="mt-0.5 size-3 shrink-0" aria-hidden />
                <blockquote>{quote}</blockquote>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

export function FitSummaryCard({ evaluation }: { evaluation: MatchEvaluation }) {
  const t = useTranslations("matching.detail.fit")
  return (
    <section aria-labelledby="match-fit-title" className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
      <h2 id="match-fit-title" className="text-sm font-semibold text-foreground">
        {t("title")}
      </h2>
      <dl className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{t("career")}</dt>
          <dd className="text-sm text-foreground">{t(`careerOutcomes.${evaluation.careerFit.outcome}`)}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{t("geography")}</dt>
          <dd className="text-sm text-foreground">{t(`geographyOutcomes.${evaluation.locationFit.outcome}`)}</dd>
        </div>
      </dl>
    </section>
  )
}
