"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, CircleAlertIcon, IdCardIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { useMasterResume } from "@/modules/onboarding/hooks/use-master-resume"
import { useResumeEditor } from "@/modules/onboarding/hooks/use-resume-editor"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { ProfileStage } from "@/modules/onboarding/ui/components/profile-stage"
import { ResumeEditorSheet } from "@/modules/onboarding/ui/components/resume-editor-sheet"
import {
  ResumeGenerationFailed,
  ResumeGenerationProgress,
} from "@/modules/onboarding/ui/components/resume-generation-status"
import { ResumePreview } from "@/modules/onboarding/ui/components/resume-preview"
import { ResumeSetupForm } from "@/modules/onboarding/ui/components/resume-setup-form"
import { ResumeVersionPanel } from "@/modules/onboarding/ui/components/resume-version-panel"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type ResumeStageProps = Pick<OnboardingOverview, "resume" | "persona" | "profile"> & {
  onCancel?: () => void
  onApproved?: () => void
}

export function ResumeStage({ resume: stage, persona, profile, onCancel, onApproved }: ResumeStageProps) {
  const t = useTranslations("onboarding")
  const containerRef = useRef<HTMLDivElement>(null)
  const [editingProfile, setEditingProfile] = useState(false)
  const resume = useMasterResume(stage)
  const editor = useResumeEditor({ applyEdit: resume.applyEdit, factContent: resume.overview.factContent })
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const agent = {
    name: agentName,
    avatarImage: persona.current?.avatarImage ?? "",
    style: personaAccentStyle(persona.catalog, persona.current?.accentColorKey),
  }
  const generation = resume.overview.generation
  const failedGeneration = generation?.status === "failed" ? generation : null
  const selected = resume.selected
  const hasVersion = resume.latest !== null
  const invalidated = resume.overview.gate.state === "invalidated"
  const eyebrow = `${t("shell.stepNumber", { number: "05" })} · ${t("stages.validated_cv")}`

  useEffect(() => {
    if (editingProfile) return
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [editingProfile])

  if (editingProfile) {
    return (
      <ProfileStage
        profile={profile}
        persona={persona}
        onCancel={() => setEditingProfile(false)}
        onConfirmed={() => setEditingProfile(false)}
      />
    )
  }

  return (
    <div
      ref={containerRef}
      data-wide-stage=""
      style={agent.style}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      <div className="flex flex-col gap-4">
        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 self-start text-muted-foreground"
            onClick={onCancel}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            {t("resume.back")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={eyebrow}
          title={hasVersion ? t("resume.reviewTitle") : t("resume.title")}
          description={t("resume.description", { name: agentName })}
        />
        <Button
          type="button"
          variant="link"
          className="h-auto max-w-full self-start p-0 text-left text-sm whitespace-normal"
          onClick={() => setEditingProfile(true)}
        >
          <IdCardIcon data-icon="inline-start" />
          {t("resume.editProfile")}
        </Button>
      </div>

      {invalidated ? (
        <div role="status" className="flex items-start gap-3 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
          <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-pretty">
            <span className="font-medium">{t("resume.invalidated.title")}</span>{" "}
            <span className="text-muted-foreground">{t("resume.invalidated.body")}</span>
          </p>
        </div>
      ) : null}

      <FormMessage message={resume.error ? t(`resume.errors.${resume.error}`) : null} />

      {resume.generating && generation ? <ResumeGenerationProgress generation={generation} agent={agent} /> : null}
      {failedGeneration && !resume.generating ? <ResumeGenerationFailed generation={failedGeneration} resume={resume} /> : null}

      {!hasVersion ? (
        resume.generating ? null : (
          <section aria-labelledby="resume-setup-title" className="flex flex-col gap-4 rounded-lg border p-4 sm:p-5">
            <div className="flex flex-col gap-1">
              <h2 id="resume-setup-title" className="text-base font-semibold">
                {t("resume.setup.title")}
              </h2>
              <p className="text-sm text-pretty text-muted-foreground">{t("resume.setup.description")}</p>
            </div>
            <ResumeSetupForm resume={resume} assist={stage.assist} agentName={agentName} variant="first" />
          </section>
        )
      ) : (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <ResumePreview version={selected} />
          <div className="flex flex-col gap-8">
            {selected ? (
              <ResumeVersionPanel
                resume={resume}
                version={selected}
                onEdit={() => editor.open(selected)}
                onApproved={onApproved}
              />
            ) : null}
            <section aria-labelledby="resume-again-title" className="flex flex-col gap-3 border-t pt-6">
              <h2 id="resume-again-title" className="text-sm font-medium">
                {t("resume.setup.againTitle")}
              </h2>
              <ResumeSetupForm
                key={selected?.id ?? "none"}
                resume={resume}
                assist={stage.assist}
                agentName={agentName}
                variant="again"
              />
            </section>
          </div>
        </div>
      )}

      <ResumeEditorSheet editor={editor} />
    </div>
  )
}
