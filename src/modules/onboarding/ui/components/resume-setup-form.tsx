"use client"

import { useId, useState } from "react"
import { RefreshCwIcon, SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { MasterResume } from "@/modules/onboarding/hooks/use-master-resume"
import type { ResumeAssistance, ResumeLanguage, ResumeTemplateKey } from "@/modules/resume/@types"
import { RESUME_LANGUAGES } from "@/modules/resume/constants/resume"
import { DEFAULT_RESUME_TEMPLATE_KEY } from "@/modules/resume/constants/templates"
import { ResumeTemplatePicker } from "@/modules/onboarding/ui/components/resume-template-picker"

type ResumeSetupFormProps = {
  resume: MasterResume
  assist: ProfileAssistState
  agentName: string
  variant: "first" | "again"
}

export function ResumeSetupForm({ resume, assist, agentName, variant }: ResumeSetupFormProps) {
  const t = useTranslations("onboarding.resume.setup")
  const tLanguages = useTranslations("onboarding.resume.languages")
  const id = useId()
  const current = resume.selected
  const [templateKey, setTemplateKey] = useState<ResumeTemplateKey>(current?.template.key ?? DEFAULT_RESUME_TEMPLATE_KEY)
  const [language, setLanguage] = useState<ResumeLanguage>(current?.language ?? resume.defaultLanguage)
  const [assisted, setAssisted] = useState(assist === "available" && current?.assistance === "ai")
  const assistance: ResumeAssistance = assist === "available" && assisted ? "ai" : "none"
  const busy = resume.isGeneratingRequest || resume.generating
  const isFirst = variant === "first"

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        resume.generate({ templateKey, language, assistance })
      }}
      className="flex flex-col gap-5"
    >
      {isFirst ? (
        <div className="flex flex-col gap-2">
          <p id={`${id}-template`} className="text-sm font-medium">
            {t("template")}
          </p>
          <ResumeTemplatePicker
            idPrefix={`${id}-template`}
            labelledBy={`${id}-template`}
            value={templateKey}
            onChange={setTemplateKey}
            disabled={busy}
            previewLanguage={language}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <p id={`${id}-language`} className="text-sm font-medium">
          {t("language")}
        </p>
        <ToggleGroup
          aria-labelledby={`${id}-language`}
          value={[language]}
          onValueChange={(values: unknown[]) => {
            const next = values[0]
            if (typeof next === "string") setLanguage(next as ResumeLanguage)
          }}
          disabled={busy}
          variant="outline"
          className="w-full"
        >
          {RESUME_LANGUAGES.map((option) => (
            <ToggleGroupItem key={option} value={option} className="h-9 flex-1">
              {tLanguages(option)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex items-start gap-3 rounded-md border p-3">
        <SparklesIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-(--persona-accent)" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label htmlFor={`${id}-assist`} className="text-sm font-medium">
            {t("assistance", { name: agentName })}
          </label>
          <p className="text-xs text-pretty text-muted-foreground">
            {assist === "available" ? t("assistanceHint", { name: agentName }) : t(`assistanceUnavailable.${assist}`)}
          </p>
        </div>
        <Switch
          id={`${id}-assist`}
          checked={assistance === "ai"}
          onCheckedChange={(checked) => setAssisted(checked === true)}
          disabled={assist !== "available" || busy}
        />
      </div>

      <Button
        type="submit"
        variant={isFirst ? "default" : "outline"}
        className="h-10 w-full rounded-md"
        disabled={busy}
        aria-busy={resume.isGeneratingRequest}
      >
        {resume.isGeneratingRequest ? (
          <Spinner data-icon="inline-start" />
        ) : isFirst ? null : (
          <RefreshCwIcon data-icon="inline-start" />
        )}
        {resume.isGeneratingRequest ? t("starting") : isFirst ? t("generate") : t("regenerate")}
      </Button>
      {isFirst ? null : <p className="text-xs text-pretty text-muted-foreground">{t("regenerateHint")}</p>}
    </form>
  )
}
