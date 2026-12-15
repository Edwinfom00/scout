import { InfoIcon, TimerIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type { DiscoveryStatistics, MatchingResult } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { durationPartsOf, usageShareOf } from "@/modules/matching/hooks/opportunity-display"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"

function Stat({ label, value }: { label: string; value: number }) {
  const format = useFormatter()
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="truncate text-[0.6875rem] text-muted-foreground" title={label}>{label}</dt>
      <dd className="text-sm font-semibold text-foreground tabular-nums">{format.number(value)}</dd>
    </div>
  )
}

function useDuration() {
  const t = useTranslations("matching.statistics.durations")
  return (seconds: number) => {
    const { hours, minutes } = durationPartsOf(seconds)
    if (hours === 0) return t("minutes", { minutes })
    if (minutes === 0) return t("hours", { hours })
    return t("hoursMinutes", { hours, minutes })
  }
}

function UsageMeter({ usage }: { usage: DiscoveryStatistics["usage"] }) {
  const t = useTranslations("matching.statistics")
  const format = useFormatter()
  const duration = useDuration()
  const share = usageShareOf(usage.chargedSeconds, usage.ceilingSeconds)
  const valueText = t("usageValue", { used: duration(usage.chargedSeconds), ceiling: duration(usage.ceilingSeconds) })

  return (
    <div className="flex flex-col gap-3 rounded-md bg-muted/40 p-3 ring-1 ring-foreground/5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
          <TimerIcon className="size-4" />
        </span>
        <p className="text-xs leading-tight font-medium text-muted-foreground">{t("usage")}</p>
      </div>
      <p className="flex items-baseline gap-1.5">
        <span className="text-xl leading-none font-semibold text-foreground tabular-nums">{duration(usage.chargedSeconds)}</span>
        <span className="text-xs text-muted-foreground">{t("usageOf", { ceiling: duration(usage.ceilingSeconds) })}</span>
      </p>
      <div
        role="meter"
        aria-label={t("usage")}
        aria-valuemin={0}
        aria-valuemax={usage.ceilingSeconds}
        aria-valuenow={usage.chargedSeconds}
        aria-valuetext={valueText}
        className="h-2 overflow-hidden rounded-md bg-foreground/10"
      >
        <div className="h-full rounded-md bg-brand" style={{ width: `${share}%` }} />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{t("remaining", { remaining: duration(usage.remainingSeconds) })}</span>
        <span className="text-muted-foreground" title={format.dateTime(usage.periodStart, { dateStyle: "full", timeStyle: "short", timeZone: "UTC" })}>
          {t("periodStart", { date: format.dateTime(usage.periodStart, { day: "numeric", month: "short", timeZone: "UTC" }) })}
        </span>
      </div>
      <p className="flex items-start gap-1.5 border-t border-foreground/10 pt-2.5 text-[0.6875rem] leading-snug text-muted-foreground">
        <InfoIcon className="mt-px size-3 shrink-0" aria-hidden />
        {t("usageHint")}
      </p>
    </div>
  )
}

export function DiscoveryStatisticsCard({ statistics, now }: { statistics: MatchingResult<DiscoveryStatistics>; now: Date }) {
  const t = useTranslations("matching.statistics")
  const format = useFormatter()

  return (
    <section aria-labelledby="discovery-statistics-title" className={`${CARD_CLASS} flex flex-col gap-4 p-4`}>
      <h2 id="discovery-statistics-title" className="text-sm font-semibold text-foreground">
        {t("title")}
      </h2>
      {statistics.ok ? (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{t("yours")}</h3>
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
              <Stat label={t("evaluated")} value={statistics.value.user.evaluated} />
              <Stat label={t("eligible")} value={statistics.value.user.eligible} />
              <Stat label={t("review")} value={statistics.value.user.review} />
              <Stat label={t("saved")} value={statistics.value.user.saved} />
              <Stat label={t("applied")} value={statistics.value.user.applied} />
              <Stat label={t("dismissed")} value={statistics.value.user.dismissed} />
            </dl>
            <p className="text-xs text-muted-foreground">
              {statistics.value.user.lastRunAt
                ? t("lastRun", { time: format.relativeTime(statistics.value.user.lastRunAt, now) })
                : t("noRun")}
            </p>
          </div>
          <div className="flex flex-col gap-2 border-t pt-3">
            <h3 className="text-xs font-medium text-muted-foreground">{t("index")}</h3>
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
              <Stat label={t("openOpportunities")} value={statistics.value.index.openOpportunities} />
              <Stat label={t("current")} value={statistics.value.index.byFreshness.current} />
              <Stat label={t("linkedDuplicates")} value={statistics.value.index.linkedDuplicates} />
            </dl>
          </div>
          <UsageMeter usage={statistics.value.usage} />
        </>
      ) : (
        <MatchingErrorMessage error={statistics.error} />
      )}
    </section>
  )
}
