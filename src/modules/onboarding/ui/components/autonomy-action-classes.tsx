"use client"

import { useState } from "react"
import { CircleAlertIcon, LockIcon, MailIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { ACTION_CLASS_DAILY_LIMITS, PLANNED_ACTION_CLASSES } from "@/modules/delegation/constants/delegation"
import type { ActionClassView } from "@/modules/onboarding/@types"
import { actionClassTarget, type AutonomyBoundariesController } from "@/modules/onboarding/hooks/use-autonomy-boundaries"
import { ToolLogo } from "@/components/shared/tool-logo"
import { TOOL_BRANDS } from "@/lib/composio/toolkits"

const PLANNED_ACTION_MESSAGE_KEYS = {
  "application.submit": "actions.planned.application_submit",
  "calendar.schedule": "actions.planned.calendar_schedule",
} as const

type ActionClassCardProps = {
  entry: ActionClassView
  controller: AutonomyBoundariesController
  agentName: string
  autopilot: boolean
}

function ActionClassCard({ entry, controller, agentName, autopilot }: ActionClassCardProps) {
  const t = useTranslations("onboarding.autonomy.actions")
  const te = useTranslations("onboarding.autonomy.errors")
  const tool = TOOL_BRANDS[entry.connection].name
  const target = actionClassTarget(entry.actionClass, entry.connection)
  const [limit, setLimit] = useState<number | null>(entry.dailyLimit)
  const busy = controller.busy === target
  const failure = controller.failure?.target === target ? controller.failure.code : null
  const locked = controller.busy !== null
  const lost = entry.decision === "granted" && !entry.eligible

  const status = lost
    ? t("lost", { tool })
    : entry.decision === "granted"
      ? t("granted", { count: entry.dailyLimit ?? 0 })
      : entry.decision === "withheld"
        ? t("withheld")
        : t("undecided")

  return (
    <li className="flex flex-col gap-4 rounded-md border p-4">
      <div className="flex items-center gap-3">
        <ToolLogo toolkit={entry.connection} name={tool} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-sm font-semibold">
            {t("emailSend")} <span className="font-normal text-muted-foreground">{t("via", { tool })}</span>
          </p>
          <p
            className={cn(
              "text-xs",
              lost ? "text-amber-600 dark:text-amber-500" : entry.decision === "granted" ? "text-(--persona-accent)" : "text-muted-foreground",
            )}
          >
            {status}
          </p>
        </div>
      </div>

      {!entry.eligible ? (
        <p className="flex items-start gap-2 text-xs text-pretty text-muted-foreground">
          <CircleAlertIcon aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          {t("notEligible", { tool })}
        </p>
      ) : autopilot ? (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-muted-foreground">{t("rulesLabel", { name: agentName })}</p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-xs text-pretty">
              {entry.rules.map((rule) => (
                <li key={rule}>{t(`rules.${rule}`)}</li>
              ))}
            </ul>
          </div>
          <div role="group" aria-label={t("limitLabel")} className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">{t("limitLabel")}</span>
            {ACTION_CLASS_DAILY_LIMITS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={limit === option}
                onClick={() => setLimit(option)}
                className={cn(
                  "inline-flex h-7 items-center rounded-md border px-2 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  limit === option
                    ? "border-(--persona-accent)/50 bg-(--persona-accent)/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted/40",
                )}
              >
                {t("limitOption", { count: option })}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              className="rounded-md"
              disabled={locked || limit === null || (entry.decision === "granted" && entry.dailyLimit === limit)}
              aria-busy={busy}
              onClick={() => void controller.decideActionClass(entry.actionClass, entry.connection, "granted", limit)}
            >
              {busy ? <Spinner data-icon="inline-start" /> : null}
              {t("grant")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-md"
              disabled={locked || entry.decision === "withheld"}
              onClick={() => void controller.decideActionClass(entry.actionClass, entry.connection, "withheld", null)}
            >
              {t("withhold")}
            </Button>
          </div>
          {limit === null ? <p className="text-xs text-muted-foreground">{t("limitRequired")}</p> : null}
        </>
      ) : null}

      {failure ? (
        <p role="alert" className="text-sm text-destructive">
          {te(failure)}
        </p>
      ) : null}
    </li>
  )
}

type AutonomyActionClassesProps = {
  controller: AutonomyBoundariesController
  agentName: string
}

export function AutonomyActionClasses({ controller, agentName }: AutonomyActionClassesProps) {
  const t = useTranslations("onboarding.autonomy")
  const mode = controller.view.mode?.mode ?? null
  const autopilot = mode === "autopilot"

  return (
    <div className="flex flex-col gap-4">
      {autopilot ? (
        <p className="text-sm text-pretty text-muted-foreground">{t("actions.description")}</p>
      ) : (
        <p className="flex items-start gap-2 rounded-md border border-dashed p-3 text-sm text-pretty text-muted-foreground">
          <MailIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {mode
            ? t("actions.notAutopilot", { mode: t(`mode.options.${mode}.name`), name: agentName })
            : t("actions.noMode", { name: agentName })}
        </p>
      )}
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {controller.view.actionClasses.map((entry) => (
          <ActionClassCard
            key={actionClassTarget(entry.actionClass, entry.connection)}
            entry={entry}
            controller={controller}
            agentName={agentName}
            autopilot={autopilot}
          />
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">{t("actions.planned.label")}</p>
        <ul className="flex flex-wrap gap-1.5">
          {PLANNED_ACTION_CLASSES.map((actionClass) => (
            <li
              key={actionClass}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-dashed px-2 text-xs text-muted-foreground"
            >
              <LockIcon aria-hidden="true" className="size-3" />
              {t(PLANNED_ACTION_MESSAGE_KEYS[actionClass])}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
