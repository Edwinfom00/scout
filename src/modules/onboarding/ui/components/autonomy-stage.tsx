"use client"

import { useEffect, useRef } from "react"
import { CheckIcon, FileClockIcon, GaugeIcon, MailIcon, ShieldCheckIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { useAutonomyBoundaries } from "@/modules/onboarding/hooks/use-autonomy-boundaries"
import { AutonomyActionClasses } from "@/modules/onboarding/ui/components/autonomy-action-classes"
import { AutonomyModePicker } from "@/modules/onboarding/ui/components/autonomy-mode-picker"
import { AutonomyTemplates } from "@/modules/onboarding/ui/components/autonomy-templates"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type AutonomyStageProps = Pick<OnboardingOverview, "autonomy" | "persona">

type SectionProps = {
  number: string
  icon: React.ReactNode
  title: string
  description: string
  done: boolean
  children: React.ReactNode
}

function BoundarySection({ number, icon, title, description, done, children }: SectionProps) {
  const t = useTranslations("onboarding.autonomy")
  return (
    <section className="flex flex-col gap-5 rounded-md border p-4 sm:p-6">
      <div className="flex items-start gap-3 border-b pb-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/30 font-mono text-xs text-muted-foreground">
          {number}
        </span>
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="mt-0.5 text-(--persona-accent)">{icon}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">{title}</h2>
              {done ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-(--persona-accent)/30 bg-(--persona-accent)/5 px-1.5 py-0.5 text-[11px] font-medium text-(--persona-accent)">
                  <CheckIcon aria-hidden="true" className="size-3" />
                  {t("set")}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">{description}</p>
          </div>
        </div>
      </div>
      {children}
    </section>
  )
}

export function AutonomyStage({ autonomy, persona }: AutonomyStageProps) {
  const t = useTranslations("onboarding")
  const ta = useTranslations("onboarding.autonomy")
  const containerRef = useRef<HTMLDivElement>(null)
  const controller = useAutonomyBoundaries({ stage: autonomy })
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const modeSet = controller.view.mode !== null
  const actionsSet =
    modeSet &&
    (controller.view.mode?.mode !== "autopilot" ||
      controller.view.actionClasses.every((entry) => !entry.eligible || entry.decision !== null))
  const templatesSet = controller.view.templates.every((template) => template.reviewed)
  const boundariesSet = controller.view.state === "boundaries_set"

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  return (
    <div
      ref={containerRef}
      data-wide-stage=""
      style={personaAccentStyle(persona.catalog, persona.current?.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      <StageHeader
        eyebrow={`${t("shell.stepNumber", { number: "09" })} · ${t("stages.autonomy_boundaries")}`}
        title={ta("title", { name: agentName })}
        description={ta("description", { name: agentName })}
      />

      <div className="grid grid-cols-3 border-y py-3" aria-label={ta("ledger.label")}>
        {[
          [ta("ledger.mode"), modeSet],
          [ta("ledger.actions"), actionsSet],
          [ta("ledger.templates"), templatesSet],
        ].map(([label, done], index) => (
          <div key={String(label)} className={cn("flex min-w-0 flex-col gap-1 px-3", index > 0 && "border-l")}>
            <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">0{index + 1}</span>
            <span className="flex items-center gap-1.5 text-xs font-medium sm:text-sm">
              {done ? <CheckIcon aria-hidden="true" className="size-3.5 shrink-0 text-(--persona-accent)" /> : null}
              <span className="truncate">{label}</span>
            </span>
          </div>
        ))}
      </div>

      <BoundarySection
        number="01"
        icon={<GaugeIcon aria-hidden="true" className="size-4" />}
        title={ta("mode.title")}
        description={ta("mode.description", { name: agentName })}
        done={modeSet}
      >
        <AutonomyModePicker controller={controller} agentName={agentName} />
      </BoundarySection>

      <BoundarySection
        number="02"
        icon={<ShieldCheckIcon aria-hidden="true" className="size-4" />}
        title={ta("actions.title")}
        description={ta("actions.sectionDescription", { name: agentName })}
        done={actionsSet}
      >
        <AutonomyActionClasses controller={controller} agentName={agentName} />
      </BoundarySection>

      <BoundarySection
        number="03"
        icon={<MailIcon aria-hidden="true" className="size-4" />}
        title={ta("templates.title")}
        description={ta("templates.sectionDescription", { name: agentName })}
        done={templatesSet}
      >
        <AutonomyTemplates controller={controller} defaultLanguage={autonomy.defaultLanguage} preview={autonomy.preview} />
      </BoundarySection>

      <Alert className={cn("rounded-md", boundariesSet && "border-(--persona-accent)/30 bg-(--persona-accent)/5")}>
        {boundariesSet ? <CheckIcon aria-hidden="true" /> : <FileClockIcon aria-hidden="true" />}
        <AlertTitle>{boundariesSet ? ta("policy.readyTitle") : ta("policy.pendingTitle")}</AlertTitle>
        <AlertDescription>
          {boundariesSet ? ta("policy.readyDescription") : ta("policy.pendingDescription")}
        </AlertDescription>
      </Alert>
    </div>
  )
}
