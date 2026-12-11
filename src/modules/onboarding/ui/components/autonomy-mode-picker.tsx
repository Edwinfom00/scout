"use client"

import { useState } from "react"
import { CheckIcon, CompassIcon, HandIcon, RocketIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { DelegationMode } from "@/modules/delegation/@types"
import { DELEGATION_MODES } from "@/modules/delegation/constants/delegation"
import type { AutonomyBoundariesController } from "@/modules/onboarding/hooks/use-autonomy-boundaries"

const MODE_ICONS: Record<DelegationMode, typeof CompassIcon> = {
  discovery: CompassIcon,
  copilot: HandIcon,
  autopilot: RocketIcon,
}

type AutonomyModePickerProps = {
  controller: AutonomyBoundariesController
  agentName: string
}

export function AutonomyModePicker({ controller, agentName }: AutonomyModePickerProps) {
  const t = useTranslations("onboarding.autonomy")
  const saved = controller.view.mode?.mode ?? null
  const [selected, setSelected] = useState<DelegationMode | null>(saved)
  const busy = controller.busy === "mode"
  const failure = controller.failure?.target === "mode" ? controller.failure.code : null

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="sr-only">{t("mode.legend", { name: agentName })}</legend>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {DELEGATION_MODES.map((mode) => {
          const Icon = MODE_ICONS[mode]
          const checked = selected === mode
          return (
            <label
              key={mode}
              className={cn(
                "flex cursor-pointer flex-col gap-3 rounded-md border p-4 text-left transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                checked ? "border-(--persona-accent) bg-(--persona-accent)/5" : "hover:bg-muted/40",
              )}
            >
              <input
                type="radio"
                name="delegation-mode"
                value={mode}
                checked={checked}
                onChange={() => setSelected(mode)}
                className="sr-only"
              />
              <span className="flex items-center gap-2">
                <Icon aria-hidden="true" className={cn("size-4", checked ? "text-(--persona-accent)" : "text-muted-foreground")} />
                <span className="text-sm font-semibold">{t(`mode.options.${mode}.name`)}</span>
                {saved === mode ? (
                  <span className="ml-auto rounded-md border px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                    {t("mode.current")}
                  </span>
                ) : null}
              </span>
              <span className="text-sm text-pretty text-muted-foreground">{t(`mode.options.${mode}.summary`, { name: agentName })}</span>
              <span className="flex flex-col gap-1.5 border-t pt-3 text-xs text-pretty">
                <span className="flex items-start gap-1.5">
                  <CheckIcon aria-hidden="true" className="mt-px size-3.5 shrink-0 text-(--persona-accent)" />
                  <span>
                    <span className="sr-only">{t("mode.canLabel")}: </span>
                    {t(`mode.options.${mode}.can`)}
                  </span>
                </span>
                <span className="flex items-start gap-1.5 text-muted-foreground">
                  <XIcon aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                  <span>
                    <span className="sr-only">{t("mode.neverLabel")}: </span>
                    {t(`mode.options.${mode}.never`)}
                  </span>
                </span>
              </span>
            </label>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          className="rounded-md"
          disabled={selected === null || selected === saved || controller.busy !== null}
          aria-busy={busy}
          onClick={() => selected && void controller.selectMode(selected)}
        >
          {busy ? <Spinner data-icon="inline-start" /> : null}
          {selected ? t("mode.choose", { mode: t(`mode.options.${selected}.name`) }) : t("mode.pick")}
        </Button>
        <p className="text-xs text-pretty text-muted-foreground">{t("mode.hint")}</p>
      </div>
      {failure ? (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${failure}`)}
        </p>
      ) : null}
    </fieldset>
  )
}
