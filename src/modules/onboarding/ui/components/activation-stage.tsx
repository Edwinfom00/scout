"use client"

import { useEffect, useRef, useState } from "react"
import { CircleSlashIcon, PowerIcon, ShieldCheckIcon, TriangleAlertIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { useActivateAgent } from "@/modules/onboarding/hooks/use-activate-agent"
import { ActivationSequence } from "@/modules/onboarding/ui/components/activation-sequence"
import { AiConsentStage } from "@/modules/onboarding/ui/components/ai-consent-stage"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { ReadinessChecklist } from "@/modules/onboarding/ui/components/readiness-checklist"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type ActivationStageProps = Pick<OnboardingOverview, "activation" | "persona" | "aiConsent">

export function ActivationStage({ activation, persona, aiConsent }: ActivationStageProps) {
  const t = useTranslations("onboarding")
  const ta = useTranslations("onboarding.activation")
  const containerRef = useRef<HTMLDivElement>(null)
  const [editingAiConsent, setEditingAiConsent] = useState(false)
  const controller = useActivateAgent()
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const ready = activation.status === "ready"
  const modeName = activation.mode ? t(`autonomy.mode.options.${activation.mode}.name`) : null

  useEffect(() => {
    if (editingAiConsent) return
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus({ preventScroll: true })
  }, [editingAiConsent, controller.receipt])

  if (editingAiConsent) {
    return (
      <AiConsentStage
        notice={aiConsent.notice}
        state={aiConsent.state}
        onCancel={() => setEditingAiConsent(false)}
        onRecorded={() => setEditingAiConsent(false)}
      />
    )
  }

  return (
    <div
      ref={containerRef}
      style={personaAccentStyle(persona.catalog, persona.current?.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      {controller.receipt ? (
        <ActivationSequence
          agentName={agentName}
          avatarImage={persona.current?.avatarImage ?? null}
          mode={activation.mode}
          onContinue={controller.finish}
        />
      ) : (
        <>
          <StageHeader
            eyebrow={`${t("shell.stepNumber", { number: "11" })} · ${t("stages.activation")}`}
            title={ready ? ta("title", { name: agentName }) : ta("blockedTitle", { name: agentName })}
            description={ready ? ta("description", { name: agentName }) : ta("blockedDescription", { name: agentName })}
          />

          <ReadinessChecklist
            gates={activation.gates}
            agentName={agentName}
            onChangeAiConsent={aiConsent.notice ? () => setEditingAiConsent(true) : undefined}
          />

          {activation.agreementIsDraft ? (
            <Alert className="rounded-md border-amber-500/30 bg-amber-500/5">
              <TriangleAlertIcon aria-hidden="true" className="text-amber-600 dark:text-amber-400" />
              <AlertTitle>{ta("draft.title")}</AlertTitle>
              <AlertDescription>{ta("draft.description")}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-5 rounded-md border p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <PowerIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-(--persona-accent)" />
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="font-semibold">{ta("panel.title", { name: agentName })}</h2>
                <p className="text-sm text-pretty text-muted-foreground">{ta("panel.description")}</p>
              </div>
            </div>

            <ul className="flex flex-col gap-2 text-sm">
              <li className="flex items-start gap-2">
                <ShieldCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                <span className="text-pretty">{ta("panel.records")}</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                <span className="text-pretty">
                  {modeName ? ta("panel.mode", { name: agentName, mode: modeName }) : ta("panel.modeUnknown", { name: agentName })}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CircleSlashIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="text-pretty">{ta("panel.noAction", { name: agentName })}</span>
              </li>
            </ul>

            {controller.failure ? (
              <p role="alert" className="text-sm text-destructive">
                {ta(`errors.${controller.failure}`)}
              </p>
            ) : null}

            <div className="flex flex-col items-stretch gap-1.5 border-t pt-4 sm:items-end">
              <Button
                type="button"
                disabled={!ready || controller.isPending}
                aria-busy={controller.isPending}
                onClick={controller.activate}
              >
                {controller.isPending ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <PowerIcon data-icon="inline-start" aria-hidden="true" />
                )}
                {controller.isPending ? ta("pending") : ta("action", { name: agentName })}
              </Button>
              {ready ? null : <span className="text-xs text-muted-foreground">{ta("hint")}</span>}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
