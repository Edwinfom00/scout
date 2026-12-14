"use client"

import { useEffect, useRef } from "react"
import { ArrowLeftIcon, ArrowRightIcon, Clock3Icon, PlugZapIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { useToolBrowser } from "@/modules/onboarding/hooks/use-tool-browser"
import { useToolConnections } from "@/modules/onboarding/hooks/use-tool-connections"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"
import { tallyToolConnections } from "@/modules/onboarding/ui/components/tool-connection-state"
import { ToolConnectionsBrowser } from "@/modules/onboarding/ui/components/tool-connections-browser"
import { ToolConnectionsHub } from "@/modules/onboarding/ui/components/tool-connections-hub"
import { useToolCopy } from "@/modules/onboarding/ui/components/tool-presentation"

type ToolConnectionsStageProps = Pick<OnboardingOverview, "toolConnections" | "persona"> & {
  onCancel?: () => void
  onDone?: () => void
}

export function ToolConnectionsStage({ toolConnections, persona, onCancel, onDone }: ToolConnectionsStageProps) {
  const t = useTranslations("onboarding")
  const tc = useTranslations("onboarding.toolConnections")
  const containerRef = useRef<HTMLDivElement>(null)
  const controller = useToolConnections({ stage: toolConnections, onDone })
  const { view } = controller
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const avatarImage = persona.current?.avatarImage || null
  const copy = useToolCopy(agentName)
  const browser = useToolBrowser(view.tools, (tool) => [copy.name(tool), copy.category(tool)])
  const tally = tallyToolConnections(view)
  const decided = view.state === "decided"
  const generalFailure = controller.failure?.toolkit === null ? controller.failure.code : null

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname)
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
      <div className="flex flex-col gap-4">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" className="-ml-2 self-start text-muted-foreground" onClick={onCancel}>
            <ArrowLeftIcon data-icon="inline-start" />
            {tc("back")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={`${t("shell.stepNumber", { number: "08" })} · ${t("stages.tool_connections")}`}
          title={onCancel ? tc("editTitle") : tc("title", { name: agentName })}
          description={tc("description", { name: agentName })}
        />
      </div>

      {!controller.available ? (
        <Alert className="rounded-md">
          <PlugZapIcon aria-hidden="true" />
          <AlertTitle>{tc("unavailable.title")}</AlertTitle>
          <AlertDescription>{tc("unavailable.description")}</AlertDescription>
        </Alert>
      ) : null}

      <ToolConnectionsHub
        tools={view.tools}
        tally={tally}
        agentName={agentName}
        avatarImage={avatarImage}
        onSelect={browser.select}
      >
        {decided ? (
          <Button
            type="button"
            className="h-10 w-full rounded-md"
            disabled={controller.isFinishing}
            aria-busy={controller.isFinishing}
            onClick={controller.finish}
          >
            {controller.isFinishing ? <Spinner data-icon="inline-start" /> : null}
            {onCancel ? tc("hub.done") : tc("hub.continue")}
            {controller.isFinishing ? null : <ArrowRightIcon data-icon="inline-end" />}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full rounded-md"
            disabled={tally.deferrable === 0 || controller.busyToolkit !== null}
            aria-busy={controller.busyToolkit === "all"}
            onClick={() => void controller.deferRemaining()}
          >
            {controller.busyToolkit === "all" ? <Spinner data-icon="inline-start" /> : <Clock3Icon data-icon="inline-start" />}
            {tc("hub.deferRest", { count: tally.deferrable })}
          </Button>
        )}
        <p className="text-xs text-pretty text-muted-foreground lg:text-center">
          {decided
            ? tc("hub.continueHint")
            : tally.deferrable === 0 && tally.open > 0
              ? tc("hub.pendingHint")
              : tc("hub.optionalNote")}
        </p>
        {generalFailure ? (
          <p role="alert" className="text-sm text-destructive lg:text-center">
            {tc(`errors.${generalFailure}`, { tool: "" })}
          </p>
        ) : null}
      </ToolConnectionsHub>

      <ToolConnectionsBrowser browser={browser} controller={controller} agentName={agentName} />
    </div>
  )
}
