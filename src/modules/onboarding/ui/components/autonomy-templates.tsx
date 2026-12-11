"use client"

import { useMemo, useState } from "react"
import { CheckIcon, FileTextIcon, LanguagesIcon, MailIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { AutonomyBoundariesController, AutonomyErrorCode } from "@/modules/onboarding/hooks/use-autonomy-boundaries"
import { STARTER_TEMPLATES } from "@/modules/templates/constants/starter-templates"
import {
  TEMPLATE_DEFAULT_MODES,
  TEMPLATE_KEYS,
  TEMPLATE_LANGUAGES,
  TEMPLATE_LIMITS,
  TEMPLATE_MODES,
} from "@/modules/templates/constants/templates"
import type {
  TemplateIssueCode,
  TemplateIssues,
  TemplateKey,
  TemplateLanguage,
  TemplateMode,
  TemplatePreviewValues,
} from "@/modules/templates/@types"
import { renderTemplate } from "@/modules/templates/validators/template"

type AutonomyTemplatesProps = {
  controller: AutonomyBoundariesController
  defaultLanguage: TemplateLanguage
  preview: Partial<TemplatePreviewValues>
}

type TemplateEditorProps = AutonomyTemplatesProps & { templateKey: TemplateKey }

const TEMPLATE_TOKEN_VALUES = {
  recipientName: "{{recipient_name}}",
  companyName: "{{company_name}}",
  roleTitle: "{{role_title}}",
  myName: "{{my_name}}",
  myHeadline: "{{my_headline}}",
} as const

function toggleMode(modes: readonly TemplateMode[], mode: TemplateMode): TemplateMode[] {
  return modes.includes(mode) ? modes.filter((candidate) => candidate !== mode) : [...modes, mode]
}

function TemplateEditor({ controller, defaultLanguage, preview, templateKey }: TemplateEditorProps) {
  const t = useTranslations("onboarding.autonomy.templates")
  const te = useTranslations("onboarding.autonomy.errors")
  const current = controller.view.templates.find((template) => template.templateKey === templateKey)?.current ?? null
  const initialLanguage = current?.language ?? defaultLanguage
  const initialText = current ?? STARTER_TEMPLATES[templateKey][initialLanguage]
  const [language, setLanguage] = useState<TemplateLanguage>(initialLanguage)
  const [subject, setSubject] = useState(initialText.subject)
  const [body, setBody] = useState(initialText.body)
  const [allowedModes, setAllowedModes] = useState<TemplateMode[]>(
    current ? [...current.allowedModes] : [...TEMPLATE_DEFAULT_MODES],
  )
  const [issues, setIssues] = useState<TemplateIssues>({})
  const [failure, setFailure] = useState<AutonomyErrorCode | null>(null)
  const busy = controller.busy === templateKey
  const values = useMemo<TemplatePreviewValues>(
    () => ({
      recipient_name: t("preview.samples.recipient_name"),
      company_name: t("preview.samples.company_name"),
      role_title: preview.role_title || t("preview.samples.role_title"),
      my_name: preview.my_name || t("preview.samples.my_name"),
      my_headline: preview.my_headline || t("preview.samples.my_headline"),
    }),
    [preview, t],
  )

  const issueText = (code: TemplateIssueCode | undefined) => (code ? t(`issues.${code}`) : null)

  const changeLanguage = (next: TemplateLanguage) => {
    setLanguage(next)
    if (current?.language === next) {
      setSubject(current.subject)
      setBody(current.body)
      setAllowedModes([...current.allowedModes])
    } else {
      setSubject(STARTER_TEMPLATES[templateKey][next].subject)
      setBody(STARTER_TEMPLATES[templateKey][next].body)
    }
    setIssues({})
    setFailure(null)
  }

  const save = async () => {
    setFailure(null)
    setIssues({})
    const result = await controller.confirmTemplate({ templateKey, language, subject, body, allowedModes })
    if (!result.ok) {
      setIssues(result.issues)
      setFailure(result.code)
    }
  }

  return (
    <div className="grid gap-5 border-t pt-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        <FormMessage message={failure ? te(failure) : null} />

        <div className="flex flex-col gap-2">
          <Label>{t("languageLabel")}</Label>
          <div role="group" aria-label={t("languageLabel")} className="flex gap-1.5">
            {TEMPLATE_LANGUAGES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={language === option}
                disabled={busy}
                onClick={() => changeLanguage(option)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  language === option
                    ? "border-(--persona-accent)/50 bg-(--persona-accent)/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                )}
              >
                <LanguagesIcon aria-hidden="true" className="size-3.5" />
                {t(`languages.${option}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${templateKey}-subject`}>{t("subjectLabel")}</Label>
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {subject.length}/{TEMPLATE_LIMITS.subjectMax}
            </span>
          </div>
          <Input
            id={`${templateKey}-subject`}
            value={subject}
            maxLength={TEMPLATE_LIMITS.subjectMax + 1}
            disabled={busy}
            aria-invalid={Boolean(issues.subject)}
            className="h-10 rounded-md"
            onChange={(event) => setSubject(event.target.value)}
          />
          {issues.subject ? <p className="text-xs text-destructive">{issueText(issues.subject)}</p> : null}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${templateKey}-body`}>{t("bodyLabel")}</Label>
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {body.length}/{TEMPLATE_LIMITS.bodyMax}
            </span>
          </div>
          <Textarea
            id={`${templateKey}-body`}
            value={body}
            maxLength={TEMPLATE_LIMITS.bodyMax + 1}
            disabled={busy}
            aria-invalid={Boolean(issues.body)}
            className="min-h-52 resize-y rounded-md"
            onChange={(event) => setBody(event.target.value)}
          />
          {issues.body ? <p className="text-xs text-destructive">{issueText(issues.body)}</p> : null}
          <p className="text-xs text-pretty text-muted-foreground">
            {t("variablesHint", TEMPLATE_TOKEN_VALUES)}
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">{t("modesLabel")}</legend>
          <p className="text-xs text-pretty text-muted-foreground">{t("modesHint")}</p>
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_MODES.map((mode) => (
              <label key={mode} className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                <Checkbox
                  checked={allowedModes.includes(mode)}
                  disabled={busy}
                  onCheckedChange={() => setAllowedModes((currentModes) => toggleMode(currentModes, mode))}
                />
                {t(`modes.${mode}`)}
              </label>
            ))}
          </div>
          {issues.allowedModes ? <p className="text-xs text-destructive">{issueText(issues.allowedModes)}</p> : null}
        </fieldset>

        <Button
          type="button"
          className="h-10 rounded-md"
          disabled={controller.busy !== null}
          aria-busy={busy}
          onClick={() => void save()}
        >
          {busy ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          {current ? t("saveChanges") : t("confirm")}
        </Button>
      </div>

      <aside className="min-w-0 self-start rounded-md border bg-muted/20 p-4 lg:sticky lg:top-20">
        <div className="mb-4 flex items-center justify-between gap-3 border-b pb-3">
          <div className="flex items-center gap-2">
            <MailIcon aria-hidden="true" className="size-4 text-(--persona-accent)" />
            <p className="text-sm font-semibold">{t("preview.title")}</p>
          </div>
          <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
            {t(`languages.${language}`)}
          </span>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-1 font-mono text-[10px] tracking-wide text-muted-foreground uppercase">{t("subjectLabel")}</p>
            <p className="text-sm font-medium wrap-break-word">
              {renderTemplate(subject, values) || t("preview.emptySubject")}
            </p>
          </div>
          <div>
            <p className="mb-1 font-mono text-[10px] tracking-wide text-muted-foreground uppercase">{t("bodyLabel")}</p>
            <p className="whitespace-pre-wrap text-sm leading-6 wrap-break-word text-muted-foreground">
              {renderTemplate(body, values) || t("preview.emptyBody")}
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}

export function AutonomyTemplates({ controller, defaultLanguage, preview }: AutonomyTemplatesProps) {
  const t = useTranslations("onboarding.autonomy.templates")
  const firstOpen = controller.view.templates.find((template) => !template.reviewed)?.templateKey ?? TEMPLATE_KEYS[0]
  const [selected, setSelected] = useState<TemplateKey>(firstOpen)
  const reviewed = controller.view.templates.filter((template) => template.reviewed).length

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-pretty text-muted-foreground">{t("description")}</p>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {t("progress", { reviewed, total: controller.view.templates.length })}
        </span>
      </div>

      <div role="tablist" aria-label={t("listLabel")} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {controller.view.templates.map((template) => {
          const active = selected === template.templateKey
          return (
            <button
              key={template.templateKey}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(template.templateKey)}
              className={cn(
                "flex min-h-16 items-start gap-2 rounded-md border p-3 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active ? "border-(--persona-accent) bg-(--persona-accent)/5" : "hover:bg-muted/40",
              )}
            >
              {template.reviewed ? (
                <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-(--persona-accent)" />
              ) : (
                <FileTextIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="flex flex-col gap-0.5">
                <span className="font-medium leading-5">{t(`items.${template.templateKey}.name`)}</span>
                <span className="text-xs text-muted-foreground">
                  {template.reviewed ? t("reviewed") : t("needsReview")}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <TemplateEditor
        key={`${selected}:${controller.view.templates.find((template) => template.templateKey === selected)?.current?.version ?? 0}`}
        controller={controller}
        defaultLanguage={defaultLanguage}
        preview={preview}
        templateKey={selected}
      />
    </div>
  )
}
