"use client"

import { useEffect, useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeftIcon, HardDriveIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import {
  blankCertification,
  blankEducation,
  blankExperience,
  blankProject,
  educationFromProposal,
  experienceFromProposal,
} from "@/modules/onboarding/hooks/profile-entry-values"
import { useConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import { useCvImport } from "@/modules/onboarding/hooks/use-cv-import"
import { useEntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import { useEntryEditor } from "@/modules/onboarding/hooks/use-entry-editor"
import {
  certificationEntrySchema,
  educationEntrySchema,
  experienceEntrySchema,
  projectEntrySchema,
} from "@/modules/professional-profile/validators/profile"
import { CertificationDialog } from "@/modules/onboarding/ui/components/certification-dialog"
import { CvImportPanel } from "@/modules/onboarding/ui/components/cv-import-panel"
import { EducationDialog } from "@/modules/onboarding/ui/components/education-dialog"
import { ExperienceDialog } from "@/modules/onboarding/ui/components/experience-dialog"
import { ProjectDialog } from "@/modules/onboarding/ui/components/project-dialog"
import { ProfileForm } from "@/modules/onboarding/ui/components/profile-form"
import { entryIssuesOf } from "@/modules/onboarding/ui/components/profile-issue"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"
import { personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"

type ProfileStageProps = Pick<OnboardingOverview, "profile" | "persona"> & {
  onCancel?: () => void
  onConfirmed?: () => void
}

export function ProfileStage({ profile, persona, onCancel, onConfirmed }: ProfileStageProps) {
  const t = useTranslations("onboarding")
  const format = useFormatter()
  const containerRef = useRef<HTMLDivElement>(null)
  const profileForm = useConfirmProfile({ current: profile.current, draftKey: profile.draftKey, onConfirmed })
  const isEditing = profile.current !== null
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const agent = {
    name: agentName,
    avatarImage: persona.current?.avatarImage ?? "",
    style: personaAccentStyle(persona.catalog, persona.current?.accentColorKey),
  }
  const issuesAt = (section: "experiences" | "education" | "projects" | "certifications", index: number) =>
    profileForm.form.getFieldState(`${section}.${index}`).error
  const eyebrow = `${t("shell.stepNumber", { number: "04" })} · ${t("stages.professional_knowledge")}`

  const experienceEditor = useEntryEditor({
    kind: "experience",
    resolver: zodResolver(experienceEntrySchema),
    blank: blankExperience,
    ownerKey: profile.draftKey,
    onSave: profileForm.saveExperience,
  })
  const educationEditor = useEntryEditor({
    kind: "education",
    resolver: zodResolver(educationEntrySchema),
    blank: blankEducation,
    ownerKey: profile.draftKey,
    onSave: profileForm.saveEducation,
  })
  const projectEditor = useEntryEditor({
    kind: "project",
    resolver: zodResolver(projectEntrySchema),
    blank: blankProject,
    ownerKey: profile.draftKey,
    onSave: profileForm.saveProject,
  })
  const certificationEditor = useEntryEditor({
    kind: "certification",
    resolver: zodResolver(certificationEntrySchema),
    blank: blankCertification,
    ownerKey: profile.draftKey,
    onSave: profileForm.saveCertification,
  })
  const cvImport = useCvImport({
    getValues: profileForm.form.getValues,
    applyImport: profileForm.applyImport,
  })
  const experienceDescribe = useEntryDescribe("experience", (entry) =>
    experienceEditor.apply(experienceFromProposal(entry)),
  )
  const educationDescribe = useEntryDescribe("education", (entry) =>
    educationEditor.apply(educationFromProposal(entry)),
  )

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  return (
    <div ref={containerRef} className="flex flex-col gap-8">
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
            {t("profile.cancel")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={eyebrow}
          title={isEditing ? t("profile.editTitle") : t("profile.title")}
          description={isEditing ? t("profile.editDescription") : t("profile.description", { name: agentName })}
        />
      </div>

      <CvImportPanel cvImport={cvImport} assist={profile.assist} agent={agent} disabled={profileForm.isPending} />

      <div className="flex items-start gap-3 rounded-md border bg-muted/30 p-3 text-sm">
        <HardDriveIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        {profileForm.restoredAt ? (
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span>
              {t("profile.draft.restored", {
                date: format.dateTime(profileForm.restoredAt, { dateStyle: "medium", timeStyle: "short" }),
              })}
            </span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-sm"
              disabled={profileForm.isPending}
              onClick={profileForm.discardDraft}
            >
              {t("profile.draft.discard")}
            </Button>
          </div>
        ) : (
          <span className="text-muted-foreground">{t("profile.draft.autosave")}</span>
        )}
      </div>

      <ProfileForm
        {...profileForm}
        assist={profile.assist}
        onNewExperience={(describe) => {
          experienceEditor.openNew()
          if (describe) experienceDescribe.openPanel()
          else experienceDescribe.reset()
        }}
        onEditExperience={(index) => {
          experienceDescribe.reset()
          experienceEditor.openEdit(
            index,
            profileForm.form.getValues(`experiences.${index}`),
            entryIssuesOf("experience", issuesAt("experiences", index)),
          )
        }}
        onNewEducation={(describe) => {
          educationEditor.openNew()
          if (describe) educationDescribe.openPanel()
          else educationDescribe.reset()
        }}
        onEditEducation={(index) => {
          educationDescribe.reset()
          educationEditor.openEdit(
            index,
            profileForm.form.getValues(`education.${index}`),
            entryIssuesOf("education", issuesAt("education", index)),
          )
        }}
        onNewProject={projectEditor.openNew}
        onEditProject={(index) =>
          projectEditor.openEdit(
            index,
            profileForm.form.getValues(`projects.${index}`) ?? blankProject(),
            entryIssuesOf("project", issuesAt("projects", index)),
          )
        }
        onNewCertification={certificationEditor.openNew}
        onEditCertification={(index) =>
          certificationEditor.openEdit(
            index,
            profileForm.form.getValues(`certifications.${index}`) ?? blankCertification(),
            entryIssuesOf("certification", issuesAt("certifications", index)),
          )
        }
      />

      <ExperienceDialog
        editor={experienceEditor}
        describe={experienceDescribe}
        assist={profile.assist}
        agent={agent}
      />
      <EducationDialog
        editor={educationEditor}
        describe={educationDescribe}
        assist={profile.assist}
        agent={agent}
      />
      <ProjectDialog editor={projectEditor} assist={profile.assist} />
      <CertificationDialog editor={certificationEditor} assist={profile.assist} />
    </div>
  )
}
