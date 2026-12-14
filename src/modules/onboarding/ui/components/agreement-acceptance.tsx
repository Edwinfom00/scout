"use client"

import { FilePenLineIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { BaseNoticeDocument } from "@/modules/onboarding/@types"
import { useAcceptAgreement } from "@/modules/onboarding/hooks/use-accept-agreement"
import { agreementSectionNumber } from "@/modules/onboarding/ui/components/agreement-reader"
import { SectionJumpButton } from "@/modules/onboarding/ui/components/section-jump-button"

type AgreementAcceptanceProps = {
  document: BaseNoticeDocument
  agentName: string
  onNavigate: (key: string) => void
}

type CheckRowProps = {
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
  children: React.ReactNode
  aside?: React.ReactNode
}

function CheckRow({ checked, disabled, onChange, children, aside }: CheckRowProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-md border p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        checked ? "border-(--persona-accent)/50 bg-(--persona-accent)/5" : "hover:bg-muted/40",
      )}
    >
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
        <Checkbox className="mt-0.5" checked={checked} disabled={disabled} onCheckedChange={(value) => onChange(value === true)} />
        <span className="text-sm leading-6 text-pretty">{children}</span>
      </label>
      {aside}
    </div>
  )
}

export function AgreementAcceptance({ document, agentName, onNavigate }: AgreementAcceptanceProps) {
  const t = useTranslations("onboarding.agreement.accept")
  const controller = useAcceptAgreement(document)
  const keySections = document.requiredAcknowledgements.flatMap((id) => {
    const index = document.sections.findIndex((section) => section.id === id)
    return index === -1 ? [] : [{ id, index, title: document.sections[index].title }]
  })

  return (
    <div className="flex flex-col gap-5 rounded-md border p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <FilePenLineIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-(--persona-accent)" />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-semibold">{t("title", { version: document.version })}</h2>
          <p className="text-sm text-pretty text-muted-foreground">{t("description", { count: keySections.length })}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {keySections.map((section) => (
          <CheckRow
            key={section.id}
            checked={controller.acknowledged.has(section.id)}
            disabled={controller.isPending}
            onChange={(checked) => controller.toggle(section.id, checked)}
            aside={
              <SectionJumpButton
                label={t("read", { number: agreementSectionNumber(section.index) })}
                onClick={() => onNavigate(section.id)}
              />
            }
          >
            {t("acknowledge")}{" "}
            <span className="font-mono text-xs text-muted-foreground tabular-nums">{agreementSectionNumber(section.index)}</span>{" "}
            <span lang={document.language} className="font-medium">
              {section.title}
            </span>
          </CheckRow>
        ))}
        <CheckRow checked={controller.affirmed} disabled={controller.isPending} onChange={controller.setAffirmed}>
          <span className="font-medium">{t("affirm", { version: document.version, name: agentName })}</span>
        </CheckRow>
      </div>

      <p className="text-xs text-pretty text-muted-foreground">{t("scope")}</p>

      {controller.failure ? (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${controller.failure}`)}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 font-mono text-[11px] break-all text-muted-foreground">
          {t("fingerprint")} {document.contentHash}
        </p>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
          <Button
            type="button"
            disabled={!controller.complete || controller.isPending}
            aria-busy={controller.isPending}
            onClick={controller.accept}
          >
            {controller.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <FilePenLineIcon data-icon="inline-start" aria-hidden="true" />
            )}
            {controller.isPending ? t("pending") : t("action")}
          </Button>
          {controller.complete ? null : <span className="text-xs text-muted-foreground">{t("hint")}</span>}
        </div>
      </div>
    </div>
  )
}
