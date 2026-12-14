"use client"

import { useMemo, useRef, useState } from "react"
import {
  BracesIcon,
  CheckIcon,
  CircleDotIcon,
  FileTextIcon,
  LanguagesIcon,
  MailIcon,
  RotateCcwIcon,
  SendIcon,
  UndoIcon,
  UserCheckIcon,
} from "lucide-react"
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
import {
  insertToken,
  limitTone,
  nextUnreviewed,
  sameDraft,
  templateSegments,
  variableToken,
  type LimitTone,
  type TemplateDraft,
} from "@/modules/onboarding/ui/components/template-draft"
import { STARTER_TEMPLATES } from "@/modules/templates/constants/starter-templates"
import {
  TEMPLATE_DEFAULT_MODES,
  TEMPLATE_LANGUAGES,
  TEMPLATE_LIMITS,
  TEMPLATE_MODES,
  TEMPLATE_VARIABLES,
} from "@/modules/templates/constants/templates"
import type {
  TemplateIssueCode,
  TemplateIssues,
  TemplateKey,
  TemplateLanguage,
  TemplateMode,
  TemplatePreviewValues,
} from "@/modules/templates/@types"

type AutonomyTemplatesProps = {
  controller: AutonomyBoundariesController
  defaultLanguage: TemplateLanguage
  preview: Partial<TemplatePreviewValues>
}

type TemplateEditorProps = AutonomyTemplatesProps & {
  templateKey: TemplateKey
  onConfirmed: (templateKey: TemplateKey) => void
}

type TextField = "subject" | "body"

const TEMPLATE_TOKEN_VALUES = {
  recipientName: "{{recipient_name}}",
  companyName: "{{company_name}}",
  roleTitle: "{{role_title}}",
  myName: "{{my_name}}",
  myHeadline: "{{my_headline}}",
} as const

const MODE_ICONS = {
  copilot: UserCheckIcon,
  autopilot: SendIcon,
} as const satisfies Record<TemplateMode, React.ComponentType<{ className?: string }>>

const LIMIT_TONE_CLASS = {
  ok: "text-muted-foreground",
  near: "text-amber-600 dark:text-amber-400",
  over: "text-destructive",
} as const satisfies Record<LimitTone, string>

function toggleMode(modes: readonly TemplateMode[], mode: TemplateMode): TemplateMode[] {
  return TEMPLATE_MODES.filter((candidate) => (candidate === mode ? !modes.includes(mode) : modes.includes(candidate)))
}

function tabPanelId(templateKey: TemplateKey) {
  return `template-panel-${templateKey}`
}

function tabId(templateKey: TemplateKey) {
  return `template-tab-${templateKey}`
}

function CharacterCount({ length, max }: { length: number; max: number }) {
  return (
    <span className={cn("font-mono text-[10px] tabular-nums", LIMIT_TONE_CLASS[limitTone(length, max)])}>
      {length}/{max}
    </span>
  )
}

function ResolvedText({ text, values, emptyText }: { text: string; values: TemplatePreviewValues; emptyText: string }) {
  const t = useTranslations("onboarding.autonomy.templates")
  if (!text.trim()) return <span className="text-muted-foreground/70 italic">{emptyText}</span>
  return (
    <>
      {templateSegments(text).map((segment, index) => {
        if (segment.kind === "text") return <span key={index}>{segment.value}</span>
        if (segment.kind === "unknown") {
          return (
            <span
              key={index}
              title={t("preview.unknownVariable")}
              className="rounded-sm bg-destructive/10 px-0.5 font-mono text-[0.85em] text-destructive underline decoration-dotted underline-offset-2"
            >
              {segment.raw}
            </span>
          )
        }
        return (
          <span
            key={index}
            title={segment.raw}
            className="rounded-sm bg-(--persona-accent)/10 px-0.5 text-foreground"
          >
            {values[segment.name]}
          </span>
        )
      })}
    </>
  )
}

function initialDrafts(
  templateKey: TemplateKey,
  current: { language: TemplateLanguage; subject: string; body: string; allowedModes: readonly TemplateMode[] } | null,
): Record<TemplateLanguage, TemplateDraft> {
  const modes = current ? [...current.allowedModes] : [...TEMPLATE_DEFAULT_MODES]
  return Object.fromEntries(
    TEMPLATE_LANGUAGES.map((language) => {
      const source = current?.language === language ? current : STARTER_TEMPLATES[templateKey][language]
      return [language, { subject: source.subject, body: source.body, allowedModes: [...modes] }]
    }),
  ) as Record<TemplateLanguage, TemplateDraft>
}

function TemplateEditor({ controller, defaultLanguage, preview, templateKey, onConfirmed }: TemplateEditorProps) {
  const t = useTranslations("onboarding.autonomy.templates")
  const te = useTranslations("onboarding.autonomy.errors")
  const current = controller.view.templates.find((template) => template.templateKey === templateKey)?.current ?? null
  const [language, setLanguage] = useState<TemplateLanguage>(current?.language ?? defaultLanguage)
  const [drafts, setDrafts] = useState(() => initialDrafts(templateKey, current))
  const [issues, setIssues] = useState<TemplateIssues>({})
  const [failure, setFailure] = useState<AutonomyErrorCode | null>(null)
  const subjectRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const lastField = useRef<TextField>("body")
  const busy = controller.busy === templateKey
  const locked = controller.busy !== null
  const draft = drafts[language]
  const starter = STARTER_TEMPLATES[templateKey][language]
  const saved = current !== null && current.language === language && sameDraft(draft, current)
  const isStarterText = draft.subject === starter.subject && draft.body === starter.body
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

  const updateDraft = (patch: Partial<TemplateDraft>) => {
    setDrafts((previous) => ({ ...previous, [language]: { ...previous[language], ...patch } }))
    setFailure(null)
  }

  const updateText = (field: TextField, value: string) => {
    updateDraft({ [field]: value })
    if (issues[field]) setIssues((previous) => ({ ...previous, [field]: undefined }))
  }

  const changeLanguage = (next: TemplateLanguage) => {
    setDrafts((previous) => ({ ...previous, [next]: { ...previous[next], allowedModes: [...previous[language].allowedModes] } }))
    setLanguage(next)
    setIssues({})
    setFailure(null)
  }

  const insertVariable = (token: string) => {
    const field = lastField.current
    const element = field === "subject" ? subjectRef.current : bodyRef.current
    const result = insertToken(draft[field], element?.selectionStart ?? null, element?.selectionEnd ?? null, token)
    updateText(field, result.text)
    requestAnimationFrame(() => {
      element?.focus()
      element?.setSelectionRange(result.caret, result.caret)
    })
  }

  const restoreStarter = () => {
    updateDraft({ subject: starter.subject, body: starter.body })
    setIssues({})
  }

  const discardChanges = () => {
    if (!current) return
    setDrafts(initialDrafts(templateKey, current))
    setLanguage(current.language)
    setIssues({})
    setFailure(null)
  }

  const save = async () => {
    setFailure(null)
    setIssues({})
    const result = await controller.confirmTemplate({ templateKey, language, ...draft })
    if (result.ok) {
      onConfirmed(templateKey)
      return
    }
    setIssues(result.issues)
    setFailure(result.code)
  }

  const status = saved
    ? { icon: CheckIcon, tone: "text-(--persona-accent)", text: t("status.saved", { version: current.version }) }
    : current
      ? { icon: CircleDotIcon, tone: "text-amber-600 dark:text-amber-400", text: t("status.unsaved") }
      : { icon: FileTextIcon, tone: "text-muted-foreground", text: t("status.starter") }
  const StatusIcon = status.icon

  return (
    <div
      id={tabPanelId(templateKey)}
      role="tabpanel"
      aria-labelledby={tabId(templateKey)}
      className="grid gap-6 border-t pt-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={cn("flex items-center gap-1.5 text-xs font-medium", status.tone)} aria-live="polite">
            <StatusIcon aria-hidden="true" className="size-3.5" />
            {status.text}
          </p>
          <div role="group" aria-label={t("languageLabel")} className="flex gap-1 rounded-md border p-0.5">
            {TEMPLATE_LANGUAGES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={language === option}
                disabled={locked}
                onClick={() => changeLanguage(option)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
                  language === option
                    ? "bg-(--persona-accent)/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                )}
              >
                {language === option ? <LanguagesIcon aria-hidden="true" className="size-3.5" /> : null}
                {t(`languages.${option}`)}
              </button>
            ))}
          </div>
        </div>

        <FormMessage message={failure ? te(failure) : null} />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${templateKey}-subject`}>{t("subjectLabel")}</Label>
            <CharacterCount length={draft.subject.length} max={TEMPLATE_LIMITS.subjectMax} />
          </div>
          <Input
            ref={subjectRef}
            id={`${templateKey}-subject`}
            value={draft.subject}
            maxLength={TEMPLATE_LIMITS.subjectMax + 1}
            disabled={busy}
            aria-invalid={Boolean(issues.subject)}
            aria-describedby={issues.subject ? `${templateKey}-subject-issue` : undefined}
            className="h-10 rounded-md"
            onFocus={() => {
              lastField.current = "subject"
            }}
            onChange={(event) => updateText("subject", event.target.value)}
          />
          {issues.subject ? (
            <p id={`${templateKey}-subject-issue`} className="text-xs text-destructive">
              {issueText(issues.subject)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`${templateKey}-body`}>{t("bodyLabel")}</Label>
            <CharacterCount length={draft.body.length} max={TEMPLATE_LIMITS.bodyMax} />
          </div>
          <Textarea
            ref={bodyRef}
            id={`${templateKey}-body`}
            value={draft.body}
            maxLength={TEMPLATE_LIMITS.bodyMax + 1}
            disabled={busy}
            aria-invalid={Boolean(issues.body)}
            aria-describedby={issues.body ? `${templateKey}-body-issue` : undefined}
            className="min-h-60 resize-y rounded-md leading-6"
            onFocus={() => {
              lastField.current = "body"
            }}
            onChange={(event) => updateText("body", event.target.value)}
          />
          {issues.body ? (
            <p id={`${templateKey}-body-issue`} className="text-xs text-destructive">
              {issueText(issues.body)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <p id={`${templateKey}-variables`} className="flex items-center gap-1.5 text-sm font-medium">
            <BracesIcon aria-hidden="true" className="size-3.5 text-(--persona-accent)" />
            {t("insertLabel")}
          </p>
          <p className="sr-only">{t("variablesHint", TEMPLATE_TOKEN_VALUES)}</p>
          <div role="group" aria-labelledby={`${templateKey}-variables`} className="flex flex-wrap gap-1.5">
            {TEMPLATE_VARIABLES.map((name) => (
              <button
                key={name}
                type="button"
                disabled={locked}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insertVariable(variableToken(name))}
                className="group inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs transition-colors outline-none hover:border-(--persona-accent)/50 hover:bg-(--persona-accent)/5 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
              >
                <span className="font-medium">{t(`variables.${name}`)}</span>
                <span className="font-mono text-[10px] text-muted-foreground group-hover:text-foreground">
                  {variableToken(name)}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-pretty text-muted-foreground">{t("insertHint")}</p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">{t("modesLabel")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {TEMPLATE_MODES.map((mode) => {
              const checked = draft.allowedModes.includes(mode)
              const ModeIcon = MODE_ICONS[mode]
              return (
                <label
                  key={mode}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    checked ? "border-(--persona-accent)/50 bg-(--persona-accent)/5" : "hover:bg-muted/40",
                    busy && "cursor-not-allowed opacity-60",
                  )}
                >
                  <Checkbox
                    className="mt-0.5"
                    checked={checked}
                    disabled={busy}
                    onCheckedChange={() => updateDraft({ allowedModes: toggleMode(draft.allowedModes, mode) })}
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-sm font-medium">
                      <ModeIcon aria-hidden="true" className="size-3.5 text-(--persona-accent)" />
                      {t(`modes.${mode}`)}
                    </span>
                    <span className="text-xs text-pretty text-muted-foreground">{t(`modeDescriptions.${mode}`)}</span>
                  </span>
                </label>
              )
            })}
          </div>
          <p
            className={cn(
              "text-xs text-pretty",
              draft.allowedModes.length === 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
            )}
          >
            {draft.allowedModes.length === 0 ? t("modesNone") : t("modesHint")}
          </p>
          {issues.allowedModes ? <p className="text-xs text-destructive">{issueText(issues.allowedModes)}</p> : null}
        </fieldset>

        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1">
            {current && !saved ? (
              <Button type="button" variant="ghost" size="sm" className="rounded-md" disabled={locked} onClick={discardChanges}>
                <UndoIcon data-icon="inline-start" />
                {t("discard")}
              </Button>
            ) : null}
            {!isStarterText ? (
              <Button type="button" variant="ghost" size="sm" className="rounded-md" disabled={locked} onClick={restoreStarter}>
                <RotateCcwIcon data-icon="inline-start" />
                {t("restoreStarter")}
              </Button>
            ) : null}
          </div>
          <Button
            type="button"
            className="h-10 rounded-md sm:min-w-44"
            disabled={locked || saved}
            aria-busy={busy}
            onClick={() => void save()}
          >
            {busy ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            {saved ? t("upToDate") : current ? t("saveChanges") : t("confirm")}
          </Button>
        </div>
      </div>

      <aside className="min-w-0 self-start lg:sticky lg:top-20" aria-label={t("preview.title")}>
        <div className="overflow-hidden rounded-md border">
          <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <MailIcon aria-hidden="true" className="size-4 text-(--persona-accent)" />
              <p className="text-sm font-semibold">{t("preview.title")}</p>
            </div>
            <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
              {t(`languages.${language}`)}
            </span>
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-b px-4 py-3 text-xs">
            <dt className="text-muted-foreground">{t("preview.from")}</dt>
            <dd className="truncate font-medium">{values.my_name}</dd>
            <dt className="text-muted-foreground">{t("preview.to")}</dt>
            <dd className="truncate">{values.recipient_name}</dd>
            <dt className="text-muted-foreground">{t("subjectLabel")}</dt>
            <dd className="font-medium wrap-break-word">
              <ResolvedText text={draft.subject} values={values} emptyText={t("preview.emptySubject")} />
            </dd>
          </dl>
          <p className="min-h-48 px-4 py-4 text-sm leading-6 whitespace-pre-wrap wrap-break-word">
            <ResolvedText text={draft.body} values={values} emptyText={t("preview.emptyBody")} />
          </p>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-pretty text-muted-foreground">
          <span aria-hidden="true" className="mt-1 inline-block size-2 shrink-0 rounded-sm bg-(--persona-accent)/30" />
          {t("preview.legend")}
        </p>
      </aside>
    </div>
  )
}

export function AutonomyTemplates({ controller, defaultLanguage, preview }: AutonomyTemplatesProps) {
  const t = useTranslations("onboarding.autonomy.templates")
  const templates = controller.view.templates
  const firstOpen = templates.find((template) => !template.reviewed)?.templateKey ?? templates[0].templateKey
  const [selected, setSelected] = useState<TemplateKey>(firstOpen)
  const [notice, setNotice] = useState<string | null>(null)
  const tabRefs = useRef(new Map<TemplateKey, HTMLButtonElement>())
  const reviewed = templates.filter((template) => template.reviewed).length
  const allReviewed = reviewed === templates.length
  const selectedVersion = templates.find((template) => template.templateKey === selected)?.current?.version ?? 0

  const select = (templateKey: TemplateKey, focus = false) => {
    setSelected(templateKey)
    if (focus) tabRefs.current.get(templateKey)?.focus()
  }

  const handleTabKey = (event: React.KeyboardEvent, index: number) => {
    const last = templates.length - 1
    const target =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? index === last ? 0 : index + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? index === 0 ? last : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null
    if (target === null) return
    event.preventDefault()
    select(templates[target].templateKey, true)
  }

  const handleConfirmed = (templateKey: TemplateKey) => {
    const name = t(`items.${templateKey}.name`)
    const remaining = templates.map((template) =>
      template.templateKey === templateKey ? { ...template, reviewed: true } : template,
    )
    const next = nextUnreviewed(remaining, templateKey)
    setNotice(next ? t("confirmedNext", { template: name, next: t(`items.${next}.name`) }) : t("confirmedAll", { template: name }))
    if (next) select(next)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-pretty text-muted-foreground">{t("description")}</p>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {t("progress", { reviewed, total: templates.length })}
          </span>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {templates.map((template) => (
            <span
              key={template.templateKey}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                template.reviewed ? "bg-(--persona-accent)" : "bg-muted",
              )}
            />
          ))}
        </div>
      </div>

      <div role="tablist" aria-label={t("listLabel")} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {templates.map((template, index) => {
          const active = selected === template.templateKey
          return (
            <button
              key={template.templateKey}
              ref={(node) => {
                if (node) tabRefs.current.set(template.templateKey, node)
                else tabRefs.current.delete(template.templateKey)
              }}
              id={tabId(template.templateKey)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={tabPanelId(template.templateKey)}
              tabIndex={active ? 0 : -1}
              onKeyDown={(event) => handleTabKey(event, index)}
              onClick={() => {
                setNotice(null)
                select(template.templateKey)
              }}
              className={cn(
                "flex min-h-20 flex-col gap-1.5 rounded-md border p-3 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                active ? "border-(--persona-accent) bg-(--persona-accent)/5" : "hover:bg-muted/40",
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-medium leading-5">{t(`items.${template.templateKey}.name`)}</span>
                {template.reviewed ? (
                  <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-(--persona-accent)" />
                ) : (
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-amber-500/80" />
                )}
              </span>
              <span className="text-xs leading-4 text-pretty text-muted-foreground">
                {t(`items.${template.templateKey}.description`)}
              </span>
              <span className="mt-auto font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                {template.current
                  ? t("versionMeta", {
                      version: template.current.version,
                      language: t(`languages.${template.current.language}`),
                    })
                  : t("needsReview")}
              </span>
            </button>
          )
        })}
      </div>

      <FormMessage variant="success" message={notice} />
      {allReviewed && !notice ? <FormMessage variant="success" message={t("allReviewed")} /> : null}

      <TemplateEditor
        key={`${selected}:${selectedVersion}`}
        controller={controller}
        defaultLanguage={defaultLanguage}
        preview={preview}
        templateKey={selected}
        onConfirmed={handleConfirmed}
      />
    </div>
  )
}
