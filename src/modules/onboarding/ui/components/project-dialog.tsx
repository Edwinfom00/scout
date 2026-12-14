"use client"

import { CalendarCheckIcon, CalendarIcon, CalendarXIcon, Link2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { MonthPicker } from "@/components/shared/month-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import type { useEntryEditor } from "@/modules/onboarding/hooks/use-entry-editor"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { monthOf } from "@/modules/professional-profile/validators/profile-dates"
import type { ProfessionalProfileValues, ProjectInput } from "@/modules/professional-profile/validators/profile"
import { EntryDescribePanel, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"
import { EntryDialogFooter, type EntryPersistence } from "@/modules/onboarding/ui/components/entry-dialog-footer"
import { EntryDialog } from "@/components/shared/entry-dialog"
import { BORDERLESS_INPUT_CLASS, useMonthLabel } from "@/modules/onboarding/ui/components/profile-format"
import { issueCodeOf, useProfileIssueMessage, type IssueTarget } from "@/modules/onboarding/ui/components/profile-issue"
import { TagInput } from "@/modules/onboarding/ui/components/tag-input"

type ProjectEditor = ReturnType<typeof useEntryEditor<"project", ProfessionalProfileValues["projects"][number]>>

type ProjectDialogProps = {
  editor: ProjectEditor
  assist: ProfileAssistState
  persistence?: EntryPersistence
  breadcrumb?: string
  describe?: EntryDescribe
  agent?: DescribeAgent
}

const TITLE_ID = "project-dialog-title"

export function ProjectDialog({ editor, assist, persistence, breadcrumb, describe, agent }: ProjectDialogProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const monthLabel = useMonthLabel()
  const { form } = editor
  const close = () => {
    describe?.reset()
    editor.requestClose()
  }
  const values = useWatch({ control: form.control }) as Partial<ProjectInput>
  const errors = form.formState.errors
  const latestMonth = monthOf(new Date())
  const set = <Field extends keyof ProjectInput>(field: Field, value: ProjectInput[Field]) =>
    form.setValue(field as never, value as never, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })

  const targetOf = (field: "startMonth" | "endMonth" | "url" | "skills"): IssueTarget =>
    field === "skills" && Array.isArray(errors.skills) ? "skill.name" : `project.${field}`
  const pillErrors = (["startMonth", "endMonth", "url", "skills"] as const).flatMap((field) => {
    const code = issueCodeOf(errors[field])
    return code ? [{ message: issueMessage(code, targetOf(field)) }] : []
  })

  const monthPill = (field: "startMonth" | "endMonth", icon: React.ReactNode, emptyLabel: string) => (
    <MonthPicker
      value={values[field] ?? ""}
      onChange={(value) => set(field, value)}
      earliestYear={PROFILE_LIMITS.earliestYear}
      latestMonth={latestMonth}
      previousYearLabel={t("dialog.previousYear")}
      nextYearLabel={t("dialog.nextYear")}
      actions={
        values[field]
          ? [
              {
                label: t("dialog.clearDate"),
                icon: <CalendarXIcon data-icon="inline-start" />,
                onSelect: () => set(field, ""),
              },
            ]
          : []
      }
      render={
        <button
          type="button"
          data-invalid={!!errors[field]}
          className={cn(PROPERTY_PILL_CLASS, !values[field] && "text-muted-foreground")}
        />
      }
    >
      {icon}
      <span>
        {values[field]
          ? t(field === "startMonth" ? "experience.fields.startValue" : "experience.fields.endValue", {
              month: monthLabel(values[field] ?? ""),
            })
          : emptyLabel}
      </span>
    </MonthPicker>
  )

  return (
    <EntryDialog
      open={editor.isOpen}
      title={editor.isNew ? t("dialog.newTitle.project") : t("dialog.editTitle.project")}
      description={t("dialog.description.project")}
      titleFieldId={TITLE_ID}
      breadcrumb={breadcrumb}
      isExpanded={editor.isExpanded}
      onToggleExpanded={editor.toggleExpanded}
      onRequestClose={close}
      isNew={editor.isNew}
      isConfirmOpen={editor.isConfirmOpen}
      onConfirmOpenChange={editor.setIsConfirmOpen}
      onSaveDraft={() => {
        describe?.reset()
        editor.saveDraftAndClose()
      }}
      onDiscard={() => {
        describe?.reset()
        editor.discardAndClose()
      }}
      busy={Boolean(persistence?.isPending) || Boolean(describe?.isPending)}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.stopPropagation()
          void editor.onSubmit(event)
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-2 pb-2 max-sm:px-4 [&>*]:shrink-0">
          {describe && agent ? <EntryDescribePanel kind="project" describe={describe} agent={agent} /> : null}
          <Input
            id={TITLE_ID}
            autoComplete="off"
            placeholder={t("projects.fields.name")}
            aria-label={t("projects.fields.name")}
            maxLength={PROFILE_LIMITS.projectName}
            aria-invalid={!!errors.name}
            className={cn(BORDERLESS_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name && { message: issueMessage(errors.name.message, "project.name") }]} />
          <Input
            autoComplete="off"
            placeholder={t("projects.fields.rolePlaceholder")}
            aria-label={t("projects.fields.role")}
            maxLength={PROFILE_LIMITS.projectRole}
            aria-invalid={!!errors.role}
            className={cn(BORDERLESS_INPUT_CLASS, "h-8 text-[15px] text-foreground/85")}
            {...form.register("role")}
          />
          <FieldError errors={[errors.role && { message: issueMessage(errors.role.message, "project.role") }]} />
          <Textarea
            aria-label={t("projects.fields.summary")}
            placeholder={t("projects.fields.summaryPlaceholder")}
            maxLength={PROFILE_LIMITS.summary}
            aria-invalid={!!errors.summary}
            className={cn(
              BORDERLESS_INPUT_CLASS,
              "mt-2 min-h-24 resize-none overflow-hidden text-sm leading-6",
              editor.isExpanded && "flex-1",
            )}
            {...form.register("summary")}
          />
          <FieldError errors={[errors.summary && { message: issueMessage(errors.summary.message, "project.summary") }]} />
          <div className="flex flex-col gap-1.5 pt-2">
            <TagInput
              value={values.skills ?? []}
              onChange={(skills) => set("skills", skills)}
              max={PROFILE_LIMITS.projectSkills}
              maxLength={PROFILE_LIMITS.skill}
              label={t("projects.fields.skills")}
              placeholder={t("projects.fields.skillsPlaceholder")}
              removeLabel={(name) => t("skills.remove", { name })}
              invalid={!!errors.skills}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2 pb-3 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:[&>*]:shrink-0">
          {monthPill("startMonth", <CalendarIcon aria-hidden="true" />, t("experience.fields.startMonth"))}
          {monthPill("endMonth", <CalendarCheckIcon aria-hidden="true" />, t("experience.fields.endMonth"))}
          <label
            data-invalid={!!errors.url}
            className={cn(PROPERTY_PILL_CLASS, "max-w-72 cursor-text focus-within:ring-2 focus-within:ring-ring/50")}
          >
            <Link2Icon aria-hidden="true" />
            <input
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder={t("projects.fields.url")}
              aria-label={t("projects.fields.url")}
              maxLength={PROFILE_LIMITS.url}
              className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
              {...form.register("url")}
            />
          </label>
        </div>
        {pillErrors.length > 0 ? <FieldError className="px-5 pb-2 max-sm:px-4" errors={pillErrors} /> : null}

        <EntryDialogFooter
          kind="project"
          assist={assist}
          isNew={editor.isNew}
          createMore={editor.createMore}
          onCreateMoreChange={editor.setCreateMore}
          describe={describe}
          onCancel={close}
          persistence={persistence}
        />
      </form>
    </EntryDialog>
  )
}
