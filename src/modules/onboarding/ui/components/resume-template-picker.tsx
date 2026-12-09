"use client"

import { useTranslations } from "next-intl"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import type { ResumeTemplateKey } from "@/modules/resume/@types"
import { RESUME_TEMPLATE_KEYS } from "@/modules/resume/constants/templates"

type ResumeTemplatePickerProps = {
  idPrefix: string
  value: ResumeTemplateKey
  onChange: (value: ResumeTemplateKey) => void
  disabled?: boolean
  labelledBy: string
  compact?: boolean
}

function TemplateSketch({ template }: { template: ResumeTemplateKey }) {
  const centered = template !== "modern"
  const tight = template === "compact"
  const accent = template === "modern" ? "bg-sky-700/70 dark:bg-sky-400/70" : "bg-slate-700/70 dark:bg-slate-300/70"
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex aspect-[1/1.3] w-full flex-col rounded-sm border bg-white p-2 shadow-xs dark:bg-neutral-900",
        tight ? "gap-1" : "gap-1.5",
      )}
    >
      <span className={cn("flex flex-col gap-0.5", centered ? "items-center" : "items-start")}>
        <span className={cn("h-1.5 w-1/2 rounded-full", accent)} />
        <span className="h-0.5 w-1/3 rounded-full bg-muted-foreground/40" />
      </span>
      {[0, 1, 2].map((block) => (
        <span key={block} className="flex flex-col gap-0.5">
          <span className={cn("h-0.5 w-1/4 rounded-full", accent)} />
          {template !== "modern" ? <span className="h-px w-full bg-muted-foreground/30" /> : null}
          <span className="h-0.5 w-full rounded-full bg-muted-foreground/25" />
          <span className="h-0.5 w-5/6 rounded-full bg-muted-foreground/25" />
          {tight ? null : <span className="h-0.5 w-2/3 rounded-full bg-muted-foreground/25" />}
        </span>
      ))}
    </span>
  )
}

export function ResumeTemplatePicker({
  idPrefix,
  value,
  onChange,
  disabled,
  labelledBy,
  compact = false,
}: ResumeTemplatePickerProps) {
  const t = useTranslations("onboarding.resume.templates")

  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onChange(next as ResumeTemplateKey)}
      disabled={disabled}
      aria-labelledby={labelledBy}
      className="grid grid-cols-3 gap-2"
    >
      {RESUME_TEMPLATE_KEYS.map((template) => {
        const id = `${idPrefix}-${template}`
        const checked = value === template
        return (
          <label
            key={template}
            htmlFor={id}
            className={cn(
              "group flex cursor-pointer flex-col gap-2 rounded-md border p-2 transition-colors has-disabled:cursor-not-allowed has-disabled:opacity-60",
              checked ? "border-(--persona-accent) bg-(--persona-accent)/[0.04]" : "hover:bg-muted/40",
            )}
          >
            {compact ? null : <TemplateSketch template={template} />}
            <span className="flex items-center gap-2">
              <RadioGroupItem id={id} value={template} />
              <span className="min-w-0 truncate text-sm font-medium">{t(`${template}.name`)}</span>
            </span>
            {compact ? null : <span className="text-xs text-pretty text-muted-foreground">{t(`${template}.hint`)}</span>}
          </label>
        )
      })}
    </RadioGroup>
  )
}
