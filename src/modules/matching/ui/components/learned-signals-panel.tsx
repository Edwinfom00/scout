"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type {
  FeedbackRecord,
  FeedbackSignal,
  LearnedSearchSignals,
  MatchingResult,
} from "@/modules/matching/@types";
import { CARD_CLASS } from "@/modules/matching/constants/feed";
import { useCountryName } from "@/modules/matching/hooks/use-country-name";
import { useFeedbackRetraction } from "@/modules/matching/hooks/use-feedback-retraction";
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message";

function signedPoints(value: number) {
  return value > 0 ? `+${value}` : `${value}`.replace("-", "−");
}

function SignalItem({
  signal,
  feedback,
  retraction,
}: {
  signal: FeedbackSignal;
  feedback: readonly FeedbackRecord[];
  retraction: ReturnType<typeof useFeedbackRetraction>;
}) {
  const t = useTranslations("matching");
  const format = useFormatter();
  const countryName = useCountryName();
  const subject =
    signal.code === "feedback_location_declined"
      ? countryName(signal.key)
      : signal.key;
  const sources = feedback.filter((record) =>
    signal.feedbackIds.includes(record.id),
  );

  return (
    <li className="flex flex-col gap-2 rounded-md bg-muted/50 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm text-foreground">
          {t(`learned.signals.${signal.code}`, { subject })}
        </p>
        <span className="shrink-0 text-xs font-semibold text-foreground tabular-nums">
          {t("learned.adjustment", { value: signedPoints(signal.adjustment) })}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{t("learned.from")}</p>
      <ul className="flex flex-col gap-1">
        {sources.map((record) => {
          const kind = t(`actions.kinds.${record.kind}`);
          const date = format.dateTime(record.createdAt, {
            dateStyle: "medium",
          });
          const retracting = retraction.retractingId === record.id;
          return (
            <li
              key={record.id}
              className="flex items-center justify-between gap-2 text-xs text-foreground">
              <span className="min-w-0 truncate">
                {t("learned.source", { feedback: kind, date })}
              </span>
              <Button
                type="button"
                variant="link"
                className="h-auto shrink-0 p-0 text-xs"
                disabled={retraction.retractingId !== null}
                aria-busy={retracting}
                aria-label={t("learned.retractLabel", { feedback: kind, date })}
                onClick={() => retraction.retract(record.id)}>
                {retracting ? <Spinner data-icon="inline-start" /> : null}
                {retracting ? t("learned.retracting") : t("learned.retract")}
              </Button>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

export function LearnedSignalsPanel({
  learned,
}: {
  learned: MatchingResult<LearnedSearchSignals>;
}) {
  const t = useTranslations("matching.learned");
  const retraction = useFeedbackRetraction();

  return (
    <section
      aria-labelledby="learned-signals-title"
      className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
      <div className="flex flex-col gap-1">
        <h2
          id="learned-signals-title"
          className="text-sm font-semibold text-foreground">
          {t("title")}
        </h2>
        <p className="text-xs text-muted-foreground">{t("description")}</p>
      </div>
      {learned.ok ? (
        learned.value.signals.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {learned.value.signals.map((signal) => (
              <SignalItem
                key={`${signal.code}-${signal.key}`}
                signal={signal}
                feedback={learned.value.feedback}
                retraction={retraction}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        )
      ) : (
        <MatchingErrorMessage error={learned.error} />
      )}
      <MatchingErrorMessage error={retraction.error} />
    </section>
  );
}
