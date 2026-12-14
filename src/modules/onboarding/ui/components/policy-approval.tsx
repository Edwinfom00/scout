"use client"

import { useState } from "react"
import { ArrowRightIcon, BadgeCheckIcon, DownloadIcon, ShieldCheckIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { PolicyMaterialSection, PolicySection } from "@/modules/delegation/@types"
import { POLICY_MATERIAL_SECTIONS } from "@/modules/delegation/constants/policy"
import type { PolicyVersionView } from "@/modules/onboarding/@types"
import { policyFileRoute } from "@/modules/onboarding/constants/routes"
import type { AutonomyBoundariesController } from "@/modules/onboarding/hooks/use-autonomy-boundaries"

type PolicyApprovalProps = {
  controller: AutonomyBoundariesController
  onNavigate: (key: string) => void
  policy: PolicyVersionView
  agentName: string
}

type CheckRowProps = {
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
  children: React.ReactNode
  aside?: React.ReactNode
}

function sectionsOf(policy: PolicyVersionView, keys: readonly PolicyMaterialSection[]): PolicySection[] {
  return keys.flatMap((key) => policy.document.sections.filter((section) => section.key === key))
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

export function PolicyApproval({ controller, onNavigate, policy, agentName }: PolicyApprovalProps) {
  const t = useTranslations("onboarding.autonomy")
  const [acknowledged, setAcknowledged] = useState<ReadonlySet<PolicyMaterialSection>>(new Set())
  const [fullReview, setFullReview] = useState(false)
  const busy = controller.busy === "policy:approve"
  const failure = controller.failure?.target === "policy:approve" ? controller.failure.code : null
  const complete = acknowledged.size === POLICY_MATERIAL_SECTIONS.length && fullReview

  const toggle = (key: PolicyMaterialSection, checked: boolean) =>
    setAcknowledged((previous) => {
      const next = new Set(previous)
      if (checked) next.add(key)
      else next.delete(key)
      return next
    })

  return (
    <div className="flex flex-col gap-5 rounded-md border p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <ShieldCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-(--persona-accent)" />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-semibold">{t("policy.approve.title", { version: policy.version })}</h3>
          <p className="text-sm text-pretty text-muted-foreground">{t("policy.approve.description")}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {sectionsOf(policy, POLICY_MATERIAL_SECTIONS).map((section) => {
          const key = section.key as PolicyMaterialSection
          return (
            <CheckRow
              key={key}
              checked={acknowledged.has(key)}
              disabled={busy}
              onChange={(checked) => toggle(key, checked)}
              aside={
                <Button type="button" variant="link" size="sm" className="h-auto shrink-0 p-0 text-xs" onClick={() => onNavigate(key)}>
                  {t("policy.approve.read", { number: section.number })}
                </Button>
              }
            >
              {t("policy.approve.acknowledge", { number: section.number, title: t(`policy.sections.${key}`) })}
            </CheckRow>
          )
        })}
        <CheckRow checked={fullReview} disabled={busy} onChange={setFullReview}>
          <span className="font-medium">{t("policy.approve.full", { name: agentName })}</span>
        </CheckRow>
      </div>

      {failure ? (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${failure}`)}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 font-mono text-[11px] break-all text-muted-foreground">
          {t("policy.meta.fingerprint")} {policy.contentHash}
        </p>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
          <Button
            type="button"
            disabled={!complete || busy}
            onClick={() => controller.approvePolicy(policy.id, policy.contentHash, [...acknowledged])}
          >
            {busy ? <Spinner data-icon="inline-start" /> : <BadgeCheckIcon data-icon="inline-start" aria-hidden="true" />}
            {t("policy.approve.action", { version: policy.version })}
          </Button>
          {complete ? null : <span className="text-xs text-muted-foreground">{t("policy.approve.hint")}</span>}
        </div>
      </div>
    </div>
  )
}

type PolicyReceiptProps = {
  policy: PolicyVersionView
  approval: { version: number; approvedAt: Date; acknowledgedSections: readonly PolicyMaterialSection[] }
  agentName: string
  onContinue: () => void
  continuing: boolean
}

export function PolicyReceipt({ policy, approval, agentName, onContinue, continuing }: PolicyReceiptProps) {
  const t = useTranslations("onboarding.autonomy")
  const format = useFormatter()

  return (
    <div className="flex flex-col gap-5 rounded-md border border-(--persona-accent)/40 bg-(--persona-accent)/5 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-(--persona-accent)/40 bg-background text-(--persona-accent)">
          <BadgeCheckIcon aria-hidden="true" className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-semibold">{t("policy.approved.title", { version: approval.version })}</h3>
          <p className="text-sm text-pretty text-muted-foreground">
            {t("policy.approved.description", {
              date: format.dateTime(approval.approvedAt, { dateStyle: "long", timeStyle: "short" }),
              name: agentName,
            })}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{t("policy.approved.acknowledged")}</p>
        <ul className="flex flex-wrap gap-2">
          {sectionsOf(policy, approval.acknowledgedSections).map((section) => (
            <li key={section.key} className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs">
              <span className="font-mono text-muted-foreground tabular-nums">{String(section.number).padStart(2, "0")}</span>
              {t(`policy.sections.${section.key}`)}
            </li>
          ))}
        </ul>
      </div>

      <p className="font-mono text-[11px] break-all text-muted-foreground">
        {t("policy.meta.fingerprint")} {policy.contentHash}
      </p>

      <div className="flex flex-col gap-3 border-t border-(--persona-accent)/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-pretty text-muted-foreground">{t("policy.approved.hint")}</p>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Button variant="outline" nativeButton={false} render={<a href={policyFileRoute(policy.id)} download />}>
            <DownloadIcon data-icon="inline-start" aria-hidden="true" />
            {t("policy.meta.download")}
          </Button>
          <Button type="button" onClick={onContinue} disabled={continuing}>
            {continuing ? <Spinner data-icon="inline-start" /> : null}
            {t("policy.approved.continue")}
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}
