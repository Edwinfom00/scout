"use client"

import { useState } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Skeleton } from "@/components/ui/skeleton"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import type { ResumeLanguage, ResumeTemplateKey } from "@/modules/resume/@types"
import { RESUME_ROUTES } from "@/modules/resume/constants/resume"
import { RESUME_TEMPLATE_KEYS } from "@/modules/resume/constants/templates"

type ResumeTemplatePickerProps = {
  idPrefix: string
  value: ResumeTemplateKey
  onChange: (value: ResumeTemplateKey) => void
  disabled?: boolean
  labelledBy: string
  previewLanguage?: ResumeLanguage
}

type PreviewState = "loading" | "ready" | "failed"

function TemplatePreview({ template, language }: { template: ResumeTemplateKey; language: ResumeLanguage }) {
  const src = RESUME_ROUTES.templatePreview(template, language)
  const [state, setState] = useState<{ src: string; status: PreviewState }>({ src, status: "loading" })
  const status = state.src === src ? state.status : "loading"

  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[210/297] w-full overflow-hidden rounded-sm border bg-white shadow-xs"
    >
      {status === "loading" ? <Skeleton className="absolute inset-2 rounded-sm bg-neutral-200" /> : null}
      {status === "failed" ? null : (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          unoptimized
          draggable={false}
          onLoad={() => setState({ src, status: "ready" })}
          onError={() => setState({ src, status: "failed" })}
          className={cn(
            "absolute inset-0 size-full object-contain object-top transition-opacity duration-200",
            status === "ready" ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </span>
  )
}

export function ResumeTemplatePicker({
  idPrefix,
  value,
  onChange,
  disabled,
  labelledBy,
  previewLanguage,
}: ResumeTemplatePickerProps) {
  const t = useTranslations("onboarding.resume.templates")
  const withPreview = previewLanguage !== undefined

  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onChange(next as ResumeTemplateKey)}
      disabled={disabled}
      aria-labelledby={labelledBy}
      className={cn(
        "grid grid-cols-3 gap-2",
        withPreview &&
          "max-sm:-mx-4 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-1",
      )}
    >
      {RESUME_TEMPLATE_KEYS.map((template) => {
        const id = `${idPrefix}-${template}`
        const checked = value === template
        return (
          <label
            key={template}
            htmlFor={id}
            className={cn(
              "group flex min-w-0 cursor-pointer flex-col gap-2 rounded-md border p-2 transition-colors has-disabled:cursor-not-allowed has-disabled:opacity-60",
              withPreview && "max-sm:w-[70%] max-sm:shrink-0 max-sm:snap-start",
              checked ? "border-(--persona-accent) bg-(--persona-accent)/4" : "hover:bg-muted/40",
            )}
          >
            {withPreview ? <TemplatePreview template={template} language={previewLanguage} /> : null}
            <span className="flex items-center gap-2">
              <RadioGroupItem id={id} value={template} />
              <span className="min-w-0 truncate text-sm font-medium">{t(`${template}.name`)}</span>
            </span>
            {withPreview ? <span className="text-xs text-pretty text-muted-foreground">{t(`${template}.hint`)}</span> : null}
          </label>
        )
      })}
    </RadioGroup>
  )
}
