"use client"

import { useMemo } from "react"
import { CalendarCheckIcon, CalendarIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { PropertyPicker } from "@/components/shared/property-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import type { useEntryEditor } from "@/modules/onboarding/hooks/use-entry-editor"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import type { EducationInput, ProfessionalProfileValues } from "@/modules/professional-profile/validators/profile"
import { EntryDescribePanel, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"
import { EntryDialogFooter, type EntryPersistence } from "@/modules/onboarding/ui/components/entry-dialog-footer"
import { FieldOfStudyField } from "@/modules/onboarding/ui/components/field-of-study-field"
import { EntryDialog } from "@/components/shared/entry-dialog"
import { BORDERLESS_INPUT_CLASS } from "@/modules/onboarding/ui/components/profile-format"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"

type EducationEditor = ReturnType<typeof useEntryEditor<"education", ProfessionalProfileValues["education"][number]>>

type EducationDialogProps = {
  editor: EducationEditor
  describe: EntryDescribe
  assist: ProfileAssistState
  agent: DescribeAgent
  persistence?: EntryPersistence
  breadcrumb?: string
}

const TITLE_ID = "education-dialog-title"

function yearOptions(latest: number) {
  return Array.from({ length: latest - PROFILE_LIMITS.earliestYear + 1 }, (_, index) => {
    const year = String(latest - index)
    return { value: year, label: year }
  })
}

export function EducationDialog({ editor, describe, assist, agent, persistence, breadcrumb }: EducationDialogProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const { form } = editor
  const values = useWatch({ control: form.control }) as Partial<EducationInput>
  const errors = form.formState.errors
  const currentYear = new Date().getUTCFullYear()
  const startYears = useMemo(() => yearOptions(currentYear), [currentYear])
  const endYears = useMemo(() => yearOptions(currentYear + PROFILE_LIMITS.educationYearsAhead), [currentYear])
  const set = <Field extends keyof EducationInput>(field: Field, value: EducationInput[Field]) =>
    form.setValue(field as never, value as never, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })

  const close = () => {
    describe.reset()
    editor.requestClose()
  }

  const pillErrors = (["fieldOfStudy", "startYear", "endYear"] as const).flatMap((field) =>
    errors[field]?.message ? [{ message: issueMessage(errors[field]?.message, `education.${field}`) }] : [],
  )

  const yearLabel = (field: "startYear" | "endYear", year: string) =>
    field === "startYear" ? t("education.fields.startValue", { year }) : t("education.fields.endValue", { year })

  const yearPill = (field: "startYear" | "endYear", icon: React.ReactNode, emptyLabel: string) => (
    <PropertyPicker
      selected={values[field] ?? ""}
      onSelect={(value) => set(field, value)}
      placeholder={t("education.fields.yearSearch")}
      emptyText={t("dialog.noMatch")}
      options={[{ value: "", label: t("dialog.noYear") }, ...(field === "startYear" ? startYears : endYears)]}
      render={
        <button
          type="button"
          data-invalid={!!errors[field]}
          className={cn(PROPERTY_PILL_CLASS, !values[field] && "text-muted-foreground")}
        />
      }
    >
      {icon}
      <span>{values[field] ? yearLabel(field, values[field]) : emptyLabel}</span>
    </PropertyPicker>
  )

  return (
    <EntryDialog
      open={editor.isOpen}
      title={editor.isNew ? t("dialog.newTitle.education") : t("dialog.editTitle.education")}
      description={t("dialog.description.education")}
      titleFieldId={TITLE_ID}
      breadcrumb={breadcrumb}
      isExpanded={editor.isExpanded}
      onToggleExpanded={editor.toggleExpanded}
      onRequestClose={close}
      isNew={editor.isNew}
      isConfirmOpen={editor.isConfirmOpen}
      onConfirmOpenChange={editor.setIsConfirmOpen}
      onSaveDraft={() => {
        describe.reset()
        editor.saveDraftAndClose()
      }}
      onDiscard={() => {
        describe.reset()
        editor.discardAndClose()
      }}
      busy={describe.isPending || Boolean(persistence?.isPending)}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.stopPropagation()
          void editor.onSubmit(event)
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-2 pb-4 max-sm:px-4 [&>*]:shrink-0">
          <EntryDescribePanel kind="education" describe={describe} agent={agent} />
          <Input
            id={TITLE_ID}
            autoComplete="off"
            placeholder={t("education.fields.qualification")}
            aria-label={t("education.fields.qualification")}
            maxLength={PROFILE_LIMITS.qualification}
            aria-invalid={!!errors.qualification}
            className={cn(BORDERLESS_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
            {...form.register("qualification")}
          />
          <FieldError errors={[errors.qualification && { message: issueMessage(errors.qualification.message, "education.qualification") }]} />
          <Input
            autoComplete="organization"
            placeholder={t("education.fields.institutionPlaceholder")}
            aria-label={t("education.fields.institution")}
            maxLength={PROFILE_LIMITS.institution}
            aria-invalid={!!errors.institution}
            className={cn(BORDERLESS_INPUT_CLASS, "h-8 text-[15px] text-foreground/85")}
            {...form.register("institution")}
          />
          <FieldError errors={[errors.institution && { message: issueMessage(errors.institution.message, "education.institution") }]} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2 pb-3 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:[&>*]:shrink-0">
          <FieldOfStudyField
            value={values.fieldOfStudy ?? ""}
            onChange={(value) => set("fieldOfStudy", value)}
            invalid={!!errors.fieldOfStudy}
          />
          {yearPill(
            "startYear",
            <CalendarIcon aria-hidden="true" />,
            t("education.fields.startYear"),
          )}
          {yearPill(
            "endYear",
            <CalendarCheckIcon aria-hidden="true" />,
            t("education.fields.endYear"),
          )}
        </div>
        {pillErrors.length > 0 ? <FieldError className="px-5 pb-2 max-sm:px-4" errors={pillErrors} /> : null}

        <EntryDialogFooter
          kind="education"
          assist={assist}
          describe={describe}
          isNew={editor.isNew}
          createMore={editor.createMore}
          onCreateMoreChange={editor.setCreateMore}
          onCancel={close}
          persistence={persistence}
        />
      </form>
    </EntryDialog>
  )
}
