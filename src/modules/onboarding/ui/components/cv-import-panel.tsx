"use client"

import { useId, useRef, useState } from "react"
import {
  CheckIcon,
  CircleAlertIcon,
  FileTextIcon,
  FileUpIcon,
  LockKeyholeIcon,
  MinusIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { CvImport } from "@/modules/onboarding/hooks/use-cv-import"
import type { CvImportSection, CvImportView, CvSectionProgress } from "@/modules/professional-profile/@types"
import { CV_IMPORT_LIMITS, CV_IMPORT_SECTIONS } from "@/modules/professional-profile/constants/profile"
import { CvImportReview } from "@/modules/onboarding/ui/components/cv-import-review"
import { CV_SECTION_ICONS } from "@/modules/onboarding/ui/components/cv-section-icon"
import { AgentAvatar, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"
import { PERSONA_ACCENT_CLASS } from "@/modules/onboarding/ui/components/persona-accent"

type CvImportPanelProps = {
  cvImport: CvImport
  assist: ProfileAssistState
  agent: DescribeAgent
  disabled: boolean
}

const MAX_MEGABYTES = CV_IMPORT_LIMITS.maxBytes / (1024 * 1024)

export function CvImportPanel({ cvImport, assist, agent, disabled }: CvImportPanelProps) {
  const t = useTranslations("onboarding.profile.cvImport")
  const { job } = cvImport

  if (!cvImport.isLoaded) return null

  return (
    <div style={agent.style} className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-3")}>
      {cvImport.applied ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-md border border-(--persona-accent)/30 bg-(--persona-accent)/5 px-3 py-2.5 text-sm animate-in fade-in-0 slide-in-from-top-1 duration-200"
        >
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-(--persona-accent)/15 text-(--persona-accent)">
            <CheckIcon aria-hidden="true" className="size-3" />
          </span>
          <p className="min-w-0 flex-1 text-pretty">
            {t("applied", { count: cvImport.applied.count, file: cvImport.applied.fileName })}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="-my-0.5 rounded-md text-muted-foreground"
            aria-label={t("dismiss")}
            onClick={cvImport.dismissApplied}
          >
            <XIcon />
          </Button>
        </div>
      ) : null}

      {job === null ? (
        <CvDropZone cvImport={cvImport} assist={assist} agent={agent} disabled={disabled} />
      ) : job.status === "ready" ? (
        <CvImportReview cvImport={cvImport} agent={agent} disabled={disabled} />
      ) : job.status === "failed" ? (
        <CvImportFailed cvImport={cvImport} assist={assist} agent={agent} disabled={disabled} />
      ) : (
        <CvImportProgress job={job} cvImport={cvImport} agent={agent} />
      )}

      {cvImport.error && job?.status !== "failed" ? (
        <FormMessage
          message={t(`errors.${cvImport.error}`, { max: MAX_MEGABYTES, pages: CV_IMPORT_LIMITS.maxPages })}
          className="animate-in fade-in-0 duration-150"
        />
      ) : null}
    </div>
  )
}

function useFilePicker(onFile: (file: File) => void) {
  const inputRef = useRef<HTMLInputElement>(null)
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="application/pdf,.pdf"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ""
        if (file) onFile(file)
      }}
    />
  )
  return { input, open: () => inputRef.current?.click() }
}

function CvDropZone({ cvImport, assist, agent, disabled }: CvImportPanelProps) {
  const t = useTranslations("onboarding.profile.cvImport")
  const titleId = useId()
  const [isDragging, setIsDragging] = useState(false)
  const picker = useFilePicker(cvImport.upload)
  const available = assist === "available"
  const busy = cvImport.isUploading
  const blocked = !available || disabled || busy

  const onDrop = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (blocked) return
    const file = event.dataTransfer.files[0]
    if (file) cvImport.upload(file)
  }

  return (
    <section
      aria-labelledby={titleId}
      aria-busy={busy}
      onDragOver={(event) => {
        if (blocked) return
        event.preventDefault()
        event.dataTransfer.dropEffect = "copy"
        setIsDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false)
      }}
      onDrop={onDrop}
      className={cn(
        "group/drop relative overflow-hidden rounded-md border border-dashed bg-muted/20 transition-[border-color,background-color] duration-200",
        available && !disabled && "hover:border-(--persona-accent)/50 hover:bg-(--persona-accent)/[0.03]",
        isDragging && "border-solid border-(--persona-accent) bg-(--persona-accent)/[0.06]",
        !available && "bg-muted/10",
      )}
    >
      {picker.input}
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <span
          className={cn(
            "relative flex size-11 shrink-0 items-center justify-center rounded-full bg-background ring-1 ring-border transition-transform duration-300",
            isDragging && "scale-110 ring-(--persona-accent)/60",
          )}
        >
          {busy ? (
            <Spinner className="size-5 text-(--persona-accent)" />
          ) : (
            <FileUpIcon
              aria-hidden="true"
              className={cn(
                "size-5 text-muted-foreground transition-colors",
                available && "text-(--persona-accent)",
                isDragging && "animate-bounce motion-reduce:animate-none",
              )}
            />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={titleId} className="text-sm font-medium">
            {isDragging ? t("dropNow") : t("title")}
          </h3>
          <p className="text-sm text-pretty text-muted-foreground">
            {available ? t("description", { name: agent.name }) : t(`unavailable.${assist}`)}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 shrink-0 rounded-md"
          disabled={blocked}
          aria-busy={busy}
          onClick={picker.open}
        >
          {busy ? <Spinner data-icon="inline-start" /> : <FileTextIcon data-icon="inline-start" />}
          {busy ? t("uploading") : t("choose")}
        </Button>
      </div>
      <p className="flex items-center gap-1.5 border-t border-dashed px-4 py-2 text-xs text-muted-foreground sm:px-5">
        <LockKeyholeIcon aria-hidden="true" className="size-3 shrink-0" />
        <span className="text-pretty">{t("privacy", { max: MAX_MEGABYTES, pages: CV_IMPORT_LIMITS.maxPages })}</span>
      </p>
    </section>
  )
}

function SectionState({ progress }: { progress: CvSectionProgress }) {
  if (progress.state === "pending") return <Spinner className="size-3.5 text-(--persona-accent)" />
  if (progress.state === "failed") return <CircleAlertIcon aria-hidden="true" className="size-3.5 text-destructive" />
  if (progress.state === "empty") return <MinusIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
  return (
    <span className="flex size-4 items-center justify-center rounded-full bg-(--persona-accent) text-background animate-in zoom-in-50 duration-200">
      <CheckIcon aria-hidden="true" className="size-2.5" strokeWidth={3} />
    </span>
  )
}

function CvImportProgress({ job, cvImport, agent }: { job: CvImportView; cvImport: CvImport; agent: DescribeAgent }) {
  const t = useTranslations("onboarding.profile.cvImport")
  const settled = CV_IMPORT_SECTIONS.filter((section) => job.sections[section].state !== "pending").length
  const reading = job.status === "reading"
  const percent = reading ? 6 : Math.round(8 + (settled / CV_IMPORT_SECTIONS.length) * 92)

  return (
    <section
      aria-busy="true"
      aria-labelledby="cv-import-progress-title"
      className="relative overflow-hidden rounded-md border bg-muted/20 animate-in fade-in-0 duration-200"
    >
      <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-3">
        <AgentAvatar agent={agent} size="md" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 id="cv-import-progress-title" className="truncate text-sm font-medium">
            {reading ? t("progress.reading", { name: agent.name }) : t("progress.extracting", { name: agent.name })}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {job.pageCount === null ? job.fileName : t("progress.file", { file: job.fileName, pages: job.pageCount })}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 rounded-md text-muted-foreground"
          disabled={cvImport.isClosing}
          onClick={cvImport.discard}
        >
          {t("progress.stop")}
        </Button>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t("progress.label")}
        className="mx-4 h-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="relative h-full rounded-full bg-(--persona-accent) transition-[width] duration-700 ease-out"
          style={{ width: `${percent}%` }}
        >
          <span className="absolute inset-0 animate-pulse bg-background/30 motion-reduce:animate-none" />
        </div>
      </div>

      <ul aria-live="polite" className="grid gap-x-4 gap-y-0.5 px-4 pt-3 pb-3.5 sm:grid-cols-2">
        {CV_IMPORT_SECTIONS.map((section: CvImportSection) => {
          const progress = job.sections[section]
          const Icon = CV_SECTION_ICONS[section]
          return (
            <li
              key={section}
              className={cn(
                "flex h-8 items-center gap-2.5 text-[13px] transition-opacity duration-300",
                progress.state === "pending" && reading && "opacity-50",
              )}
            >
              <Icon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{t(`sections.${section}`)}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {progress.state === "done"
                  ? t("progress.found", { count: progress.count })
                  : progress.state === "empty"
                    ? t("progress.none")
                    : progress.state === "failed"
                      ? t("progress.failed")
                      : null}
              </span>
              <span className="flex w-4 justify-center">
                <SectionState progress={progress} />
              </span>
            </li>
          )
        })}
      </ul>

      <p className="border-t px-4 py-2 text-xs text-pretty text-muted-foreground">{t("progress.keepEditing")}</p>
    </section>
  )
}

function CvImportFailed({ cvImport, assist, agent, disabled }: CvImportPanelProps) {
  const t = useTranslations("onboarding.profile.cvImport")
  const picker = useFilePicker(cvImport.upload)
  const failure = cvImport.job?.failure ?? "extraction_failed"
  const blocked = assist !== "available" || disabled || cvImport.isUploading || cvImport.isClosing

  return (
    <section
      role="alert"
      className="flex flex-col gap-3 rounded-md border border-destructive/30 bg-destructive/[0.03] p-4 animate-in fade-in-0 duration-200 sm:flex-row sm:items-center"
    >
      {picker.input}
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <CircleAlertIcon aria-hidden="true" className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-medium">{t("failed.title", { file: cvImport.job?.fileName ?? "" })}</p>
        <p className="text-sm text-pretty text-muted-foreground">
          {t(`failed.${failure}`, { name: agent.name, pages: CV_IMPORT_LIMITS.maxPages })}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-md text-muted-foreground"
          disabled={cvImport.isClosing}
          onClick={cvImport.discard}
        >
          {t("failed.close")}
        </Button>
        <Button type="button" variant="outline" size="sm" className="rounded-md" disabled={blocked} onClick={picker.open}>
          {cvImport.isUploading ? <Spinner data-icon="inline-start" /> : <RotateCcwIcon data-icon="inline-start" />}
          {t("failed.retry")}
        </Button>
      </div>
    </section>
  )
}
