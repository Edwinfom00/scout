"use client"

import Image from "next/image"
import { CircleCheckIcon, CircleSlashIcon, DownloadIcon, PencilIcon, PowerIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { EditableOnboardingStage, OnboardingOverview } from "@/modules/onboarding/@types"
import { agreementFileRoute, policyFileRoute } from "@/modules/onboarding/constants/routes"

type SettingsAsideProps = {
  onboarding: OnboardingOverview
  onEdit: (stage: EditableOnboardingStage) => void
}

function AsideCard({
  title,
  onEdit,
  editLabel,
  children,
}: {
  title: string
  onEdit?: () => void
  editLabel?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {onEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label={editLabel}
            aria-haspopup="dialog"
            onClick={onEdit}
          >
            <PencilIcon />
          </Button>
        ) : null}
      </div>
      {children}
    </div>
  )
}

function DocumentLink({ href, label, detail }: { href: string; label: string; detail: string }) {
  return (
    <a
      href={href}
      download
      className="group flex cursor-pointer items-center gap-3 rounded-md py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-brand/10 group-hover:text-brand">
        <DownloadIcon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground group-hover:underline">{label}</span>
        <span className="block truncate text-xs text-muted-foreground">{detail}</span>
      </span>
    </a>
  )
}

export function SettingsAside({ onboarding, onEdit }: SettingsAsideProps) {
  const t = useTranslations("settings.aside")
  const tm = useTranslations("settings.vocabulary.mode")
  const format = useFormatter()
  const date = (value: Date) => format.dateTime(value, { dateStyle: "medium" })
  const { persona, aiConsent, autonomy, agreement, activation, acknowledgement } = onboarding
  const agent = persona.current
  const decision = aiConsent.decision
  const policy = autonomy.view.policy
  const policyApproval = policy.state === "approved" ? policy.approval : null
  const mode = autonomy.view.mode?.mode ?? activation.mode
  const accent = agent ? persona.catalog.accentColors.find((color) => color.key === agent.accentColorKey) : undefined

  return (
    <div className="flex flex-col gap-2">
      <section aria-label={t("label")} className="rounded-md bg-card p-5 ring-1 ring-foreground/10">
        <div className="flex flex-col divide-y">
          {agent ? (
            <AsideCard
              title={t("agent.title")}
              onEdit={() => onEdit("persona")}
              editLabel={t("agent.edit", { name: agent.displayName })}
            >
              <div className="mt-1 flex items-center gap-3">
                <span
                  style={{ "--agent-accent": accent?.light ?? "var(--brand)", "--agent-accent-dark": accent?.dark ?? "var(--brand)" } as React.CSSProperties}
                  className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-(--agent-accent) dark:ring-(--agent-accent-dark)"
                >
                  {agent.avatarImage ? (
                    <Image src={agent.avatarImage} alt="" width={40} height={40} unoptimized className="size-10" />
                  ) : null}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{agent.displayName}</p>
                  <p className="text-xs text-muted-foreground">
                    {mode ? t("agent.mode", { mode: tm(mode) }) : t("agent.noMode")}
                  </p>
                </div>
              </div>
            </AsideCard>
          ) : null}

          <AsideCard
            title={t("ai.title")}
            onEdit={aiConsent.notice ? () => onEdit("ai_consent") : undefined}
            editLabel={t("ai.edit")}
          >
            {decision ? (
              <p className="flex items-start gap-2 text-sm text-foreground">
                {decision.decision === "granted" ? (
                  <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                ) : (
                  <CircleSlashIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span>
                  {t(`ai.${decision.decision}`)}
                  <span className="block text-xs text-muted-foreground">
                    {t("ai.since", { date: date(decision.decidedAt), version: decision.version })}
                  </span>
                </span>
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">{t("ai.notDecided")}</p>
            )}
          </AsideCard>
        </div>
      </section>

      <section aria-labelledby="settings-documents" className="rounded-md bg-card p-5 ring-1 ring-foreground/10">
        <h2 id="settings-documents" className="text-base font-semibold text-foreground">
          {t("documents.title")}
        </h2>
        <p className="text-xs text-muted-foreground">{t("documents.caption")}</p>
        <div className="mt-3 flex flex-col gap-1">
          {policyApproval && policy.latest ? (
            <DocumentLink
              href={policyFileRoute(policy.latest.id)}
              label={t("documents.policy", { version: policyApproval.version })}
              detail={t("documents.approvedOn", { date: date(policyApproval.approvedAt) })}
            />
          ) : null}
          {agreement.acceptance ? (
            <DocumentLink
              href={agreementFileRoute(agreement.acceptance.version)}
              label={t("documents.agreement", { version: agreement.acceptance.version })}
              detail={
                agreement.acceptance.isDraft
                  ? t("documents.draft")
                  : t("documents.acceptedOn", { date: date(agreement.acceptance.acceptedAt) })
              }
            />
          ) : null}
          {acknowledgement ? (
            <p className="flex items-center gap-3 py-1.5 text-sm text-foreground">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <CircleCheckIcon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {t("documents.notice", { version: acknowledgement.version })}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {t("documents.acknowledgedOn", { date: date(acknowledgement.acknowledgedAt) })}
                </span>
              </span>
            </p>
          ) : null}
        </div>
      </section>

      {activation.receipt ? (
        <section aria-labelledby="settings-activation" className="rounded-md bg-card p-5 ring-1 ring-foreground/10">
          <h2 id="settings-activation" className="flex items-center gap-2 text-base font-semibold text-foreground">
            <PowerIcon className="size-4 text-brand" aria-hidden />
            {t("activation.title")}
          </h2>
          <p className="mt-1 text-sm text-foreground">
            {t("activation.on", { date: date(activation.receipt.activatedAt) })}
          </p>
          <p className="mt-1 font-mono text-[11px] break-all text-muted-foreground">
            {t("activation.fingerprint", { fingerprint: activation.receipt.fingerprint.slice(0, 12) })}
          </p>
        </section>
      ) : null}
    </div>
  )
}
