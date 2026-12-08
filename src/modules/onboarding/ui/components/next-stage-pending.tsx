"use client"

import { useState } from "react"
import { CircleCheckIcon, CircleSlashIcon, LockIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { AiConsentStage } from "@/modules/onboarding/ui/components/ai-consent-stage"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type NextStagePendingProps = Pick<OnboardingOverview, "acknowledgement" | "aiConsent">

type ReceiptProps = {
  icon: React.ReactNode
  title: string
  detail: string
  children?: React.ReactNode
}

function Receipt({ icon, title, detail, children }: ReceiptProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
      {icon}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm">
          <span className="font-medium">{title}</span>{" "}
          <span className="text-muted-foreground">{detail}</span>
        </p>
        {children}
      </div>
    </div>
  )
}

export function NextStagePending({ acknowledgement, aiConsent }: NextStagePendingProps) {
  const t = useTranslations("onboarding")
  const format = useFormatter()
  const [isChangingDecision, setIsChangingDecision] = useState(false)
  const formatDate = (date: Date) => format.dateTime(date, { dateStyle: "long", timeStyle: "short" })
  const decision = aiConsent.decision

  if (isChangingDecision) {
    return (
      <AiConsentStage
        notice={aiConsent.notice}
        state={aiConsent.state}
        onCancel={() => setIsChangingDecision(false)}
        onRecorded={() => setIsChangingDecision(false)}
      />
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <StageHeader eyebrow={t("next.eyebrow")} title={t("next.title")} description={t("next.description")} />
      <div className="flex flex-col gap-3">
        {acknowledgement ? (
          <Receipt
            icon={<CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.receipt", { version: acknowledgement.version })}
            detail={t("next.receiptAt", { date: formatDate(acknowledgement.acknowledgedAt) })}
          />
        ) : null}
        {decision ? (
          <Receipt
            icon={
              decision.decision === "granted" ? (
                <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
              ) : (
                <CircleSlashIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )
            }
            title={t(`next.aiReceipt.${decision.decision}`, { version: decision.version })}
            detail={t("next.receiptAt", { date: formatDate(decision.decidedAt) })}
          >
            {decision.decision === "declined" ? (
              <p className="text-sm text-pretty text-muted-foreground">{t("next.declinedNote")}</p>
            ) : null}
            {aiConsent.notice ? (
              <Button
                type="button"
                variant="link"
                className="h-auto self-start p-0 text-sm"
                onClick={() => setIsChangingDecision(true)}
              >
                {t("next.changeDecision")}
              </Button>
            ) : null}
          </Receipt>
        ) : null}
        <div className="flex items-start gap-3 rounded-lg border border-dashed p-4">
          <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">
              {t("shell.stepNumber", { number: "03" })} · {t("stages.persona")}
            </p>
            <p className="text-sm text-muted-foreground">{t("next.comingSoon")}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
