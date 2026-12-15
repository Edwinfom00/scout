import { useFormatter, useTranslations } from "next-intl"
import type { SearchRunRecord } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { durationPartsOf } from "@/modules/matching/hooks/opportunity-display"
import { SearchRunSummary } from "@/modules/matching/ui/components/search-run-summary"

function RunTime({ run }: { run: SearchRunRecord }) {
  const t = useTranslations("matching.history")
  const { hours, minutes } = durationPartsOf(run.chargedSeconds)
  const seconds = Math.round(run.activeMs / 1000)
  return (
    <p className="text-xs text-muted-foreground">
      {t("active", { seconds })}
      {" · "}
      {run.chargedSeconds > 0 ? t("charged", { hours, minutes }) : t("notCharged")}
    </p>
  )
}

export function SearchHistoryList({ runs, now }: { runs: readonly SearchRunRecord[]; now: Date }) {
  const t = useTranslations("matching.history")
  const format = useFormatter()
  if (runs.length === 0) {
    return <p className={`${CARD_CLASS} p-4 text-sm text-muted-foreground`}>{t("empty")}</p>
  }
  return (
    <ol className="flex flex-col gap-2">
      {runs.map((run) => (
        <li key={run.id} className={`${CARD_CLASS} flex flex-col gap-2 p-4`}>
          <h2 className="text-sm font-semibold text-foreground">
            {t("runTitle", { date: format.dateTime(run.createdAt, { dateStyle: "medium", timeStyle: "short" }) })}
          </h2>
          <SearchRunSummary run={run} now={now} />
          <RunTime run={run} />
        </li>
      ))}
    </ol>
  )
}
