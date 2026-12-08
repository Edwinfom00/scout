import { CircleCheckIcon, LockIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type NextStagePendingProps = Pick<OnboardingOverview, "acknowledgement">

export function NextStagePending({ acknowledgement }: NextStagePendingProps) {
  const t = useTranslations("onboarding")
  const format = useFormatter()

  return (
    <div className="flex flex-col gap-10">
      <StageHeader eyebrow={t("next.eyebrow")} title={t("next.title")} description={t("next.description")} />
      <div className="flex flex-col gap-3">
        {acknowledgement ? (
        <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
          <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          <p className="text-sm">
            <span className="font-medium">{t("next.receipt", { version: acknowledgement.version })}</span>{" "}
            <span className="text-muted-foreground">
              {t("next.receiptAt", {
                date: format.dateTime(acknowledgement.acknowledgedAt, { dateStyle: "long", timeStyle: "short" }),
              })}
            </span>
          </p>
        </div>
        ) : null}
        <div className="flex items-start gap-3 rounded-lg border border-dashed p-4">
          <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">
              {t("shell.stepNumber", { number: "02" })} · {t("stages.ai_consent")}
            </p>
            <p className="text-sm text-muted-foreground">{t("next.comingSoon")}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
