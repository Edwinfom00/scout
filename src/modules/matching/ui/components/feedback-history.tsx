"use client"

import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { FeedbackRecord } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { useFeedbackRetraction } from "@/modules/matching/hooks/use-feedback-retraction"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"

export function FeedbackHistory({ feedback }: { feedback: readonly FeedbackRecord[] }) {
  const t = useTranslations("matching")
  const format = useFormatter()
  const retraction = useFeedbackRetraction()
  const ordered = [...feedback].sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())

  return (
    <section aria-labelledby="feedback-history-title" className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
      <h2 id="feedback-history-title" className="text-sm font-semibold text-foreground">
        {t("feedbackHistory.title")}
      </h2>
      {ordered.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("feedbackHistory.empty")}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {ordered.map((record) => {
            const kind = t(`actions.kinds.${record.kind}`)
            const date = format.dateTime(record.createdAt, { dateStyle: "medium", timeStyle: "short" })
            const retracting = retraction.retractingId === record.id
            return (
              <li key={record.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className={record.retractedAt ? "text-muted-foreground line-through" : "text-foreground"}>{kind}</p>
                  <p className="text-xs text-muted-foreground">
                    {record.retractedAt
                      ? t("feedbackHistory.retracted", {
                          date,
                          retractedAt: format.dateTime(record.retractedAt, { dateStyle: "medium", timeStyle: "short" }),
                        })
                      : date}
                  </p>
                </div>
                {record.retractedAt === null ? (
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto shrink-0 p-0 text-xs"
                    disabled={retraction.retractingId !== null}
                    aria-busy={retracting}
                    aria-label={t("learned.retractLabel", { feedback: kind, date })}
                    onClick={() => retraction.retract(record.id)}
                  >
                    {retracting ? <Spinner data-icon="inline-start" /> : null}
                    {retracting ? t("learned.retracting") : t("learned.retract")}
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}
      <MatchingErrorMessage error={retraction.error} />
    </section>
  )
}
