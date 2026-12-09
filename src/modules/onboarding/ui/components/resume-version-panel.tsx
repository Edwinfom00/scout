"use client"

import { useId } from "react"
import {
  BadgeCheckIcon,
  CircleAlertIcon,
  DownloadIcon,
  PencilLineIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { RESUME_APPROVAL_CHECK_ID } from "@/modules/onboarding/constants/messages"
import { canApprove, type MasterResume } from "@/modules/onboarding/hooks/use-master-resume"
import type { ResumeVersionView } from "@/modules/resume/@types"
import { ResumeTemplatePicker } from "@/modules/onboarding/ui/components/resume-template-picker"

type ResumeVersionPanelProps = {
  resume: MasterResume
  version: ResumeVersionView
  onEdit: () => void
  onApproved?: () => void
}

function RenderState({ resume, version }: { resume: MasterResume; version: ResumeVersionView }) {
  const t = useTranslations("onboarding.resume.render")
  const render = version.render
  if (render?.status === "ready") return null
  if (render?.status === "failed") {
    return (
      <div role="alert" className="flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/[0.03] p-3 text-sm">
        <p className="flex items-start gap-2">
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span className="text-pretty">{t(`failures.${render.failure ?? "render_failed"}`)}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start rounded-md"
          disabled={resume.isRetrying}
          onClick={resume.retryRender}
        >
          {resume.isRetrying ? <Spinner data-icon="inline-start" /> : <RotateCcwIcon data-icon="inline-start" />}
          {t("retry")}
        </Button>
      </div>
    )
  }
  return (
    <p role="status" className="flex items-center gap-2 rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
      <Spinner className="size-3.5 text-(--persona-accent)" />
      {t("pending")}
    </p>
  )
}

function ApprovalSection({ resume, version, onApproved }: Omit<ResumeVersionPanelProps, "onEdit">) {
  const t = useTranslations("onboarding.resume.approval")
  const format = useFormatter()
  const gate = resume.overview.gate
  const isApproved = gate.state === "approved" && gate.approval?.resumeVersionId === version.id

  if (isApproved && version.approvedAt !== null) {
    return (
      <div role="status" className="flex items-start gap-2.5 rounded-md border border-brand/30 bg-brand/5 p-3 text-sm">
        <BadgeCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
        <p>
          <span className="font-medium">{t("approvedTitle", { version: version.version })}</span>{" "}
          <span className="text-muted-foreground">
            {t("approvedAt", { date: format.dateTime(version.approvedAt, { dateStyle: "long", timeStyle: "short" }) })}
          </span>
        </p>
      </div>
    )
  }

  if (!version.profileCurrent) {
    return <p className="rounded-md border border-dashed p-3 text-sm text-pretty text-muted-foreground">{t("outdated")}</p>
  }

  const ready = canApprove(version)

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        resume.approve(onApproved)
      }}
      className="flex flex-col gap-3 rounded-md border p-3"
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        <ShieldCheckIcon aria-hidden="true" className="size-4 text-(--persona-accent)" />
        {t("title")}
      </p>
      <label htmlFor={RESUME_APPROVAL_CHECK_ID} className="flex items-start gap-2.5 text-sm">
        <Checkbox
          id={RESUME_APPROVAL_CHECK_ID}
          checked={resume.reviewConfirmed}
          onCheckedChange={(checked) => resume.confirmReview(checked === true)}
          disabled={!ready || resume.isApproving}
          className="mt-0.5"
        />
        <span className="text-pretty">{t("check")}</span>
      </label>
      <Button
        type="submit"
        className="h-10 w-full rounded-md"
        disabled={!ready || !resume.reviewConfirmed || resume.isApproving}
        aria-busy={resume.isApproving}
      >
        {resume.isApproving ? <Spinner data-icon="inline-start" /> : null}
        {resume.isApproving ? t("approving") : t("approve", { version: version.version })}
      </Button>
      <p className="text-xs text-pretty text-muted-foreground">{ready ? t("hint") : t("notReady")}</p>
    </form>
  )
}

function VersionHistory({ resume, version }: { resume: MasterResume; version: ResumeVersionView }) {
  const t = useTranslations("onboarding.resume.history")
  const format = useFormatter()
  const versions = [...resume.overview.versions].reverse()
  if (versions.length < 2) return null

  return (
    <section aria-labelledby="resume-history-title" className="flex flex-col gap-2">
      <h3 id="resume-history-title" className="text-sm font-medium">
        {t("title")}
      </h3>
      <ul className="flex max-h-56 flex-col overflow-y-auto rounded-md border">
        {versions.map((item) => {
          const current = item.id === version.id
          return (
            <li key={item.id} className="border-b last:border-b-0">
              <button
                type="button"
                aria-current={current ? "true" : undefined}
                onClick={() => resume.select(item.id)}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  current && "bg-(--persona-accent)/[0.06]",
                )}
              >
                <span className="font-medium tabular-nums">{t("version", { version: item.version })}</span>
                <span className="text-muted-foreground">{t(`origins.${item.origin}`)}</span>
                <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                  {item.approved ? <Badge variant="secondary">{t("approved")}</Badge> : null}
                  {format.dateTime(item.createdAt, { dateStyle: "short", timeStyle: "short" })}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function ResumeVersionPanel({ resume, version, onEdit, onApproved }: ResumeVersionPanelProps) {
  const t = useTranslations("onboarding.resume")
  const templateLabelId = useId()
  const editable = version.profileCurrent && !resume.generating

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <h2 className="text-base font-semibold tabular-nums">{t("version.label", { version: version.version })}</h2>
          <Badge variant="outline">{t(`version.origins.${version.origin}`)}</Badge>
          {version.assistance === "ai" ? <Badge variant="outline">{t("version.assisted")}</Badge> : null}
          <Badge variant="outline">{t(`languages.${version.language}`)}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {version.render?.pageCount ? t("version.pages", { count: version.render.pageCount }) : null}
          {version.render?.pageCount ? " · " : null}
          {t("version.profile", { version: version.profileVersion })}
        </p>
        {version.rejectedProposals > 0 ? (
          <p className="text-xs text-pretty text-muted-foreground">
            {t("version.rejected", { count: version.rejectedProposals })}
          </p>
        ) : null}
      </div>

      <RenderState resume={resume} version={version} />

      <div className="flex flex-col gap-2">
        <p id={templateLabelId} className="flex items-center gap-2 text-sm font-medium">
          {t("actions.template")}
          {resume.isSwitchingTemplate ? <Spinner className="size-3.5" /> : null}
        </p>
        <ResumeTemplatePicker
          idPrefix={`${templateLabelId}-switch`}
          labelledBy={templateLabelId}
          value={version.template.key}
          onChange={resume.changeTemplate}
          disabled={!editable || resume.isSwitchingTemplate}
          compact
        />
        <p className="text-xs text-pretty text-muted-foreground">{t("actions.templateHint")}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-10 rounded-md" disabled={!editable} onClick={onEdit}>
          <PencilLineIcon data-icon="inline-start" />
          {t("actions.edit")}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-md"
          disabled={version.render?.status !== "ready" || resume.isDownloading}
          aria-busy={resume.isDownloading}
          onClick={resume.download}
        >
          {resume.isDownloading ? <Spinner data-icon="inline-start" /> : <DownloadIcon data-icon="inline-start" />}
          {t("actions.download")}
        </Button>
      </div>

      <ApprovalSection resume={resume} version={version} onApproved={onApproved} />

      <VersionHistory resume={resume} version={version} />
    </div>
  )
}
