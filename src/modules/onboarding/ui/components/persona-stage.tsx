"use client"

import { useEffect, useRef } from "react"
import { ArrowLeftIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { PersonaOverview } from "@/modules/onboarding/@types"
import { useConfirmPersona } from "@/modules/onboarding/hooks/use-confirm-persona"
import { PersonaForm } from "@/modules/onboarding/ui/components/persona-form"
import { PersonaPreview } from "@/modules/onboarding/ui/components/persona-preview"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type PersonaStageProps = Pick<PersonaOverview, "current" | "catalog"> & {
  onCancel?: () => void
  onConfirmed?: () => void
}

export function PersonaStage({ current, catalog, onCancel, onConfirmed }: PersonaStageProps) {
  const t = useTranslations("onboarding")
  const containerRef = useRef<HTMLDivElement>(null)
  const persona = useConfirmPersona({ current, catalog, onConfirmed })
  const isEditing = current !== null
  const eyebrow = `${t("shell.stepNumber", { number: "03" })} · ${t("stages.persona")}`

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  return (
    <div ref={containerRef} data-wide-stage="" className="flex flex-col gap-8">
      <div className="flex max-w-xl flex-col gap-4">
        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 self-start text-muted-foreground"
            onClick={onCancel}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            {t("persona.cancel")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={eyebrow}
          title={isEditing ? t("persona.editTitle") : t("persona.title")}
          description={isEditing ? t("persona.editDescription") : t("persona.description")}
        />
      </div>
      <div className="flex flex-col gap-8 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:items-start xl:gap-12">
        <div className="xl:sticky xl:top-20 xl:order-2">
          <PersonaPreview
            values={persona.values}
            catalog={catalog}
            onShuffle={persona.shuffle}
            disabled={persona.isPending}
          />
        </div>
        <PersonaForm {...persona} />
      </div>
    </div>
  )
}
