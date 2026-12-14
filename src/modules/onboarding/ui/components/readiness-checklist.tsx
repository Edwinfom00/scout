"use client"

import { CircleCheckIcon, CircleXIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { ReadinessGateResult } from "@/modules/onboarding/@types"

type ReadinessChecklistProps = {
  gates: readonly ReadinessGateResult[]
  agentName: string
  onChangeAiConsent?: () => void
}

export function ReadinessChecklist({ gates, agentName, onChangeAiConsent }: ReadinessChecklistProps) {
  const t = useTranslations("onboarding.activation")
  const passed = gates.filter((gate) => gate.passed).length

  return (
    <section aria-labelledby="readiness-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="readiness-heading" className="font-semibold">
          {t("checklist.title")}
        </h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("checklist.count", { passed, total: gates.length })}
        </p>
      </div>
      <ul className="flex flex-col divide-y rounded-md border">
        {gates.map((gate) => (
          <li key={gate.gate} className="flex items-start gap-3 px-4 py-3">
            {gate.passed ? (
              <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
            ) : (
              <CircleXIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-sm">
                <span className="font-medium">{t(`gates.${gate.gate}`, { name: agentName })}</span>
                <span className="sr-only">
                  {" "}
                  {gate.passed ? t("checklist.passed") : t("checklist.failed")}
                </span>
              </p>
              {gate.reason ? (
                <p className="text-sm text-pretty text-muted-foreground">{t(`reasons.${gate.reason}`, { name: agentName })}</p>
              ) : null}
              {gate.reason === "ai_consent_declined" && onChangeAiConsent ? (
                <Button type="button" variant="link" className="h-auto self-start p-0 text-sm" onClick={onChangeAiConsent}>
                  {t("changeAiConsent")}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
