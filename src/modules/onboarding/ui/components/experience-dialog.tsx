"use client"

import { BriefcaseBusinessIcon, CalendarCheckIcon, CalendarIcon, CalendarXIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { MonthPicker } from "@/components/shared/month-picker"
import { PropertyPicker } from "@/components/shared/property-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import type { useEntryEditor } from "@/modules/onboarding/hooks/use-entry-editor"
import { EMPLOYMENT_TYPES, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { monthOf } from "@/modules/professional-profile/validators/profile-dates"
import type { ExperienceInput, ProfessionalProfileValues } from "@/modules/professional-profile/validators/profile"
import { EntryDescribePanel, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"
import { EntryDialogFooter, type EntryPersistence } from "@/modules/onboarding/ui/components/entry-dialog-footer"
import { LocationField } from "@/modules/onboarding/ui/components/location-field"
import { EntryDialog } from "@/components/shared/entry-dialog"
import { BORDERLESS_INPUT_CLASS, useMonthLabel } from "@/modules/onboarding/ui/components/profile-format"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"

type ExperienceEditor = ReturnType<typeof useEntryEditor<"experience", ProfessionalProfileValues["experiences"][number]>>

type ExperienceDialogProps = {
  editor: ExperienceEditor
  describe: EntryDescribe
  assist: ProfileAssistState
  agent: DescribeAgent
  persistence?: EntryPersistence
  breadcrumb?: string
}

const TITLE_ID = "experience-dialog-title"

export function ExperienceDialog({ editor, describe, assist, agent, persistence, breadcrumb }: ExperienceDialogProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const monthLabel = useMonthLabel()
  const { form } = editor
  const values = useWatch({ control: form.control }) as Partial<ExperienceInput>
  const errors = form.formState.errors
  const latestMonth = monthOf(new Date())
  const set = <Field extends keyof ExperienceInput>(field: Field, value: ExperienceInput[Field]) =>
    form.setValue(field as never, value as never, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })

  const close = () => {
    describe.reset()
    editor.requestClose()
  }

  const pillErrors = (["startMonth", "endMonth", "employmentType", "location"] as const).flatMap((field) =>
    errors[field]?.message ? [{ message: issueMessage(errors[field]?.message, `experience.${field}`) }] : [],
  )

  return (
    <EntryDialog
      open={editor.isOpen}
      title={editor.isNew ? t("dialog.newTitle.experience") : t("dialog.editTitle.experience")}
      description={t("dialog.description.experience")}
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
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-2 scrollbar-none max-sm:px-4 [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
          <EntryDescribePanel kind="experience" describe={describe} agent={agent} />
          <Input
            id={TITLE_ID}
            autoComplete="organization-title"
            placeholder={t("experience.fields.title")}
            aria-label={t("experience.fields.title")}
            maxLength={PROFILE_LIMITS.title}
            aria-invalid={!!errors.title}
            className={cn(BORDERLESS_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
            {...form.register("title")}
          />
          <FieldError errors={[errors.title && { message: issueMessage(errors.title.message, "experience.title") }]} />
          <Input
            autoComplete="organization"
            placeholder={t("experience.fields.organizationPlaceholder")}
            aria-label={t("experience.fields.organization")}
            maxLength={PROFILE_LIMITS.organization}
            aria-invalid={!!errors.organization}
            className={cn(BORDERLESS_INPUT_CLASS, "h-8 text-[15px] text-foreground/85")}
            {...form.register("organization")}
          />
          <FieldError errors={[errors.organization && { message: issueMessage(errors.organization.message, "experience.organization") }]} />
          <Textarea
            aria-label={t("experience.fields.summary")}
            placeholder={t("experience.fields.summaryPlaceholder")}
            maxLength={PROFILE_LIMITS.summary}
            aria-invalid={!!errors.summary}
            className={cn(
              BORDERLESS_INPUT_CLASS,
              "mt-2 min-h-28 resize-none overflow-hidden text-sm leading-6",
              editor.isExpanded && "flex-1",
            )}
            {...form.register("summary")}
          />
          <p className="pb-2 text-right text-[11px] text-muted-foreground tabular-nums">
            {(values.summary ?? "").length} / {PROFILE_LIMITS.summary}
          </p>
          <FieldError
            className="pb-2"
            errors={[errors.summary && { message: issueMessage(errors.summary.message, "experience.summary") }]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2 pb-3 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:[&>*]:shrink-0">
          <PropertyPicker
            selected={values.employmentType ?? ""}
            onSelect={(value) => set("employmentType", value as ExperienceInput["employmentType"])}
            placeholder={t("experience.fields.employmentType")}
            emptyText={t("dialog.noMatch")}
            options={[
              { value: "", label: t("experience.fields.employmentTypeUnknown") },
              ...EMPLOYMENT_TYPES.map((type) => ({ value: type, label: t(`experience.employmentTypes.${type}`) })),
            ]}
            render={
              <button
                type="button"
                data-invalid={!!errors.employmentType}
                className={cn(PROPERTY_PILL_CLASS, !values.employmentType && "text-muted-foreground")}
              />
            }
          >
            <BriefcaseBusinessIcon aria-hidden="true" />
            <span>
              {values.employmentType
                ? t(`experience.employmentTypes.${values.employmentType}`)
                : t("experience.fields.employmentType")}
            </span>
          </PropertyPicker>

          <LocationField
            value={values.location ?? ""}
            onChange={(value) => set("location", value)}
            invalid={!!errors.location}
          />

          <MonthPicker
            value={values.startMonth ?? ""}
            onChange={(value) => set("startMonth", value)}
            earliestYear={PROFILE_LIMITS.earliestYear}
            latestMonth={latestMonth}
            previousYearLabel={t("dialog.previousYear")}
            nextYearLabel={t("dialog.nextYear")}
            render={
              <button
                type="button"
                data-invalid={!!errors.startMonth}
                className={cn(PROPERTY_PILL_CLASS, !values.startMonth && "text-muted-foreground")}
              />
            }
          >
            <CalendarIcon aria-hidden="true" />
            <span>
              {values.startMonth
                ? t("experience.fields.startValue", { month: monthLabel(values.startMonth) })
                : t("experience.fields.startMonth")}
            </span>
          </MonthPicker>

          <MonthPicker
            value={values.current ? "" : (values.endMonth ?? "")}
            onChange={(value) => {
              set("current", false)
              set("endMonth", value)
            }}
            earliestYear={PROFILE_LIMITS.earliestYear}
            latestMonth={latestMonth}
            previousYearLabel={t("dialog.previousYear")}
            nextYearLabel={t("dialog.nextYear")}
            actions={[
              {
                label: t("experience.fields.current"),
                icon: <CalendarCheckIcon data-icon="inline-start" />,
                onSelect: () => {
                  set("current", true)
                  set("endMonth", "")
                },
              },
              ...(values.endMonth || values.current
                ? [
                    {
                      label: t("dialog.clearDate"),
                      icon: <CalendarXIcon data-icon="inline-start" />,
                      onSelect: () => {
                        set("current", false)
                        set("endMonth", "")
                      },
                    },
                  ]
                : []),
            ]}
            render={
              <button
                type="button"
                data-invalid={!!errors.endMonth}
                className={cn(PROPERTY_PILL_CLASS, !values.endMonth && !values.current && "text-muted-foreground")}
              />
            }
          >
            <CalendarCheckIcon aria-hidden="true" />
            <span>
              {values.current
                ? t("experience.present")
                : values.endMonth
                  ? t("experience.fields.endValue", { month: monthLabel(values.endMonth) })
                  : t("experience.fields.endMonth")}
            </span>
          </MonthPicker>
        </div>
        {pillErrors.length > 0 ? <FieldError className="px-5 pb-2 max-sm:px-4" errors={pillErrors} /> : null}

        <EntryDialogFooter
          kind="experience"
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
