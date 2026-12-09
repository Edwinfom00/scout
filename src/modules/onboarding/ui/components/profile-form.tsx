"use client"

import { BriefcaseBusinessIcon, GraduationCapIcon, PlusIcon, SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import { useWatch } from "react-hook-form"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { ConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { ProfileEntryList, type ProfileEntryRow } from "@/modules/onboarding/ui/components/profile-entry-list"
import { useMonthLabel } from "@/modules/onboarding/ui/components/profile-format"
import { useEntryIssueMessage, useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"
import { ProfileIssueSummary } from "@/modules/onboarding/ui/components/profile-issue-summary"
import { ProfileOptionalSections } from "@/modules/onboarding/ui/components/profile-optional-sections"
import { SkillSearch } from "@/modules/onboarding/ui/components/skill-search"

type ProfileFormProps = ConfirmProfile & {
  assist: ProfileAssistState
  onNewExperience: (describe: boolean) => void
  onEditExperience: (index: number) => void
  onNewEducation: (describe: boolean) => void
  onEditEducation: (index: number) => void
  onNewProject: () => void
  onEditProject: (index: number) => void
  onNewCertification: () => void
  onEditCertification: (index: number) => void
}

export function ProfileForm({
  form,
  experiences,
  education,
  skills,
  projects,
  languages,
  certifications,
  links,
  addSkill,
  onSubmit,
  isPending,
  formError,
  assist,
  onNewExperience,
  onEditExperience,
  onNewEducation,
  onEditEducation,
  onNewProject,
  onEditProject,
  onNewCertification,
  onEditCertification,
}: ProfileFormProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const entryIssue = useEntryIssueMessage()
  const monthLabel = useMonthLabel()
  const errors = form.formState.errors
  const historyIssue = errors.experiences?.message ?? errors.experiences?.root?.message
  const roles = useWatch({ control: form.control, name: "experiences" }) ?? []
  const schooling = useWatch({ control: form.control, name: "education" }) ?? []

  const roleRows: ProfileEntryRow[] = roles.map((role, index) => {
    const end = role.current ? t("experience.present") : monthLabel(role.endMonth ?? "")
    const sameMonth = !role.current && role.endMonth === role.startMonth
    const period = !role.startMonth
      ? ""
      : sameMonth
        ? monthLabel(role.startMonth)
        : `${monthLabel(role.startMonth)} – ${end || "…"}`
    return {
      key: experiences.fields[index]?.fieldKey ?? role.id ?? String(index),
      title: role.title?.trim() || t("experience.untitled", { number: index + 1 }),
      meta: [role.organization?.trim(), period].filter(Boolean).join(" · "),
      origin: role.origin,
      issue: entryIssue("experience", errors.experiences?.[index]),
    }
  })

  const educationRows: ProfileEntryRow[] = schooling.map((entry, index) => ({
    key: education.fields[index]?.fieldKey ?? entry.id ?? String(index),
    title: entry.qualification?.trim() || t("education.untitled", { number: index + 1 }),
    meta: [entry.institution?.trim(), [...new Set([entry.startYear, entry.endYear].filter(Boolean))].join(" – ")]
      .filter(Boolean)
      .join(" · "),
    origin: entry.origin,
    issue: entryIssue("education", errors.education?.[index]),
  }))

  const addActions = (onNew: (describe: boolean) => void, full: boolean, addLabel: string) => (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-md"
        disabled={isPending || full}
        onClick={() => onNew(false)}
      >
        <PlusIcon data-icon="inline-start" />
        {addLabel}
      </Button>
      {assist === "available" ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-md text-muted-foreground"
          disabled={isPending || full}
          onClick={() => onNew(true)}
        >
          <SparklesIcon data-icon="inline-start" className="text-brand" />
          {t("describe.trigger")}
        </Button>
      ) : null}
    </div>
  )

  return (
    <DndProvider backend={HTML5Backend}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-10">
        <FormMessage message={formError ? t(`errors.${formError}`) : null} />
        <FieldGroup className="gap-10">
          <Field data-invalid={!!errors.headline}>
            <FieldLabel htmlFor="profile-headline">{t("headline.label")}</FieldLabel>
            <Input
              id="profile-headline"
              autoComplete="off"
              maxLength={PROFILE_LIMITS.headline}
              className="h-10 rounded-md"
              aria-invalid={!!errors.headline}
              aria-describedby="profile-headline-hint"
              disabled={isPending}
              {...form.register("headline")}
            />
            <FieldDescription id="profile-headline-hint">{t("headline.hint")}</FieldDescription>
            <FieldError
              errors={[
                errors.headline && {
                  message: issueMessage(errors.headline.message, "headline"),
                },
              ]}
            />
          </Field>

          <FieldSet data-invalid={!!historyIssue} className="min-w-0">
            <FieldLegend>{t("experience.legend")}</FieldLegend>
            <FieldDescription>{t("experience.hint")}</FieldDescription>
            <ProfileEntryList
              rows={roleRows}
              dragType="profile-experience"
              icon={<BriefcaseBusinessIcon aria-hidden="true" />}
              emptyText={t("experience.empty")}
              disabled={isPending}
              onOpen={onEditExperience}
              onRemove={(index) => experiences.remove(index)}
              onMove={(from, to) => experiences.move(from, to)}
            />
            {addActions(onNewExperience, experiences.fields.length >= PROFILE_LIMITS.experiences, t("experience.add"))}
            <FieldError errors={[historyIssue ? { message: issueMessage(historyIssue, "sections.experiences") } : undefined]} />
          </FieldSet>

          <FieldSet className="min-w-0">
            <FieldLegend>{t("education.legend")}</FieldLegend>
            <FieldDescription>{t("education.hint")}</FieldDescription>
            <ProfileEntryList
              rows={educationRows}
              dragType="profile-education"
              icon={<GraduationCapIcon aria-hidden="true" />}
              emptyText={t("education.empty")}
              disabled={isPending}
              onOpen={onEditEducation}
              onRemove={(index) => education.remove(index)}
              onMove={(from, to) => education.move(from, to)}
            />
            {addActions(onNewEducation, education.fields.length >= PROFILE_LIMITS.education, t("education.add"))}
          </FieldSet>

          <SkillSearch form={form} skills={skills} addSkill={addSkill} assist={assist} disabled={isPending} />
          {assist !== "available" ? (
            <p className="-mt-6 text-xs text-pretty text-muted-foreground">{t(`describe.unavailable.${assist}`)}</p>
          ) : null}

          <ProfileOptionalSections
            form={form}
            projects={projects}
            languages={languages}
            certifications={certifications}
            links={links}
            isPending={isPending}
            onNewProject={onNewProject}
            onEditProject={onEditProject}
            onNewCertification={onNewCertification}
            onEditCertification={onEditCertification}
          />
        </FieldGroup>

        <div className="flex flex-col gap-3 border-t pt-8">
          <ProfileIssueSummary
            form={form}
            onNewExperience={onNewExperience}
            onEditExperience={onEditExperience}
            onEditEducation={onEditEducation}
            onEditProject={onEditProject}
            onEditCertification={onEditCertification}
          />
          <p className="text-sm text-pretty text-muted-foreground">{t("boundaryNote")}</p>
          <Button type="submit" className="h-10 w-full rounded-md" disabled={isPending} aria-busy={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {isPending ? t("pending") : t("submit")}
          </Button>
        </div>
      </form>
    </DndProvider>
  )
}
