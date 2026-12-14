"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { ENTRY_DIALOG_BODY_CLASS, EntryDialog } from "@/components/shared/entry-dialog"
import { cn } from "@/lib/utils"
import type { EditableOnboardingStage, OnboardingOverview } from "@/modules/onboarding/@types"
import { AiConsentStage } from "@/modules/onboarding/ui/components/ai-consent-stage"
import { CareerObjectivesStage } from "@/modules/onboarding/ui/components/career-objectives-stage"
import { GeographyStage } from "@/modules/onboarding/ui/components/geography-stage"
import { PersonaStage } from "@/modules/onboarding/ui/components/persona-stage"
import { ResumeStage } from "@/modules/onboarding/ui/components/resume-stage"
import { ToolConnectionsStage } from "@/modules/onboarding/ui/components/tool-connections-stage"

type SettingsStageDialogProps = {
  stage: EditableOnboardingStage | null
  onboarding: OnboardingOverview
  onClose: () => void
}

const TITLE_ID = "settings-stage-dialog-title"

function StageEditor({
  stage,
  onboarding,
  onClose,
}: {
  stage: EditableOnboardingStage
  onboarding: OnboardingOverview
  onClose: () => void
}) {
  const { persona } = onboarding
  switch (stage) {
    case "ai_consent":
      return (
        <AiConsentStage
          notice={onboarding.aiConsent.notice}
          state={onboarding.aiConsent.state}
          onCancel={onClose}
          onRecorded={onClose}
        />
      )
    case "persona":
      return <PersonaStage current={persona.current} catalog={persona.catalog} onCancel={onClose} onConfirmed={onClose} />
    case "validated_cv":
      return (
        <ResumeStage
          resume={onboarding.resume}
          persona={persona}
          profile={onboarding.profile}
          onCancel={onClose}
          onApproved={onClose}
        />
      )
    case "career_objectives":
      return (
        <CareerObjectivesStage
          careerObjectives={onboarding.careerObjectives}
          persona={persona}
          onCancel={onClose}
          onConfirmed={onClose}
        />
      )
    case "geography":
      return (
        <GeographyStage geography={onboarding.geography} persona={persona} onCancel={onClose} onConfirmed={onClose} />
      )
    case "professional_knowledge":
      return null
    case "tool_connections":
      return (
        <ToolConnectionsStage
          toolConnections={onboarding.toolConnections}
          persona={persona}
          onCancel={onClose}
          onDone={onClose}
        />
      )
  }
}

export function SettingsStageDialog({ stage, onboarding, onClose }: SettingsStageDialogProps) {
  const t = useTranslations("settings")
  const [isExpanded, setIsExpanded] = useState(true)
  const [shownStage, setShownStage] = useState(stage)
  if (stage !== null && stage !== shownStage) setShownStage(stage)
  const title = shownStage ? t(`stages.${shownStage}`) : ""

  return (
    <EntryDialog
      open={stage !== null}
      size="stage"
      title={title}
      description={t("stageDialogDescription")}
      breadcrumb={t("breadcrumb")}
      titleFieldId={TITLE_ID}
      isExpanded={isExpanded}
      onToggleExpanded={() => setIsExpanded((value) => !value)}
      onRequestClose={onClose}
      isNew={false}
      isConfirmOpen={false}
      onConfirmOpenChange={() => undefined}
      onSaveDraft={onClose}
      onDiscard={onClose}
      busy={false}
    >
      <div id={TITLE_ID} tabIndex={-1} className={cn(ENTRY_DIALOG_BODY_CLASS, "pt-4 pb-8 outline-none sm:px-8")}>
        {shownStage ? <StageEditor stage={shownStage} onboarding={onboarding} onClose={onClose} /> : null}
      </div>
    </EntryDialog>
  )
}
