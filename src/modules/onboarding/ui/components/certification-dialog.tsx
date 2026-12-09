"use client"

import { CalendarClockIcon, CalendarIcon, CalendarXIcon, Link2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { MonthPicker } from "@/components/shared/month-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { useEntryEditor } from "@/modules/onboarding/hooks/use-entry-editor"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { monthOf } from "@/modules/professional-profile/validators/profile-dates"
import type { CertificationInput, ProfessionalProfileValues } from "@/modules/professional-profile/validators/profile"
import { EntryDialogFooter } from "@/modules/onboarding/ui/components/entry-dialog-footer"
import { ProfileEntryDialog } from "@/modules/onboarding/ui/components/profile-entry-dialog"
import { BORDERLESS_INPUT_CLASS, useMonthLabel } from "@/modules/onboarding/ui/components/profile-format"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"

type CertificationEditor = ReturnType<
  typeof useEntryEditor<"certification", ProfessionalProfileValues["certifications"][number]>
>

type CertificationDialogProps = {
  editor: CertificationEditor
  assist: ProfileAssistState
}

const TITLE_ID = "certification-dialog-title"

export function CertificationDialog({ editor, assist }: CertificationDialogProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const monthLabel = useMonthLabel()
  const { form } = editor
  const values = useWatch({ control: form.control }) as Partial<CertificationInput>
  const errors = form.formState.errors
  const now = new Date()
  const latestIssueMonth = monthOf(now)
  const latestExpiryMonth = `${now.getUTCFullYear() + PROFILE_LIMITS.certificationYearsAhead}-12`
  const set = <Field extends keyof CertificationInput>(field: Field, value: CertificationInput[Field]) =>
    form.setValue(field as never, value as never, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })

  const pillErrors = (["issueMonth", "expiryMonth", "credentialUrl"] as const).flatMap((field) =>
    errors[field]?.message ? [{ message: issueMessage(errors[field]?.message, `certification.${field}`) }] : [],
  )

  const monthPill = (
    field: "issueMonth" | "expiryMonth",
    latestMonth: string,
    icon: React.ReactNode,
    emptyLabel: string,
    valueKey: "certifications.fields.issuedValue" | "certifications.fields.expiresValue",
  ) => (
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
      <span>{values[field] ? t(valueKey, { month: monthLabel(values[field] ?? "") }) : emptyLabel}</span>
    </MonthPicker>
  )

  return (
    <ProfileEntryDialog
      open={editor.isOpen}
      title={editor.isNew ? t("dialog.newTitle.certification") : t("dialog.editTitle.certification")}
      description={t("dialog.description.certification")}
      titleFieldId={TITLE_ID}
      isExpanded={editor.isExpanded}
      onToggleExpanded={editor.toggleExpanded}
      onRequestClose={editor.requestClose}
      isNew={editor.isNew}
      isConfirmOpen={editor.isConfirmOpen}
      onConfirmOpenChange={editor.setIsConfirmOpen}
      onSaveDraft={editor.saveDraftAndClose}
      onDiscard={editor.discardAndClose}
      busy={false}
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
          <Input
            id={TITLE_ID}
            autoComplete="off"
            placeholder={t("certifications.fields.name")}
            aria-label={t("certifications.fields.name")}
            maxLength={PROFILE_LIMITS.certificationName}
            aria-invalid={!!errors.name}
            className={cn(BORDERLESS_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name && { message: issueMessage(errors.name.message, "certification.name") }]} />
          <Input
            autoComplete="organization"
            placeholder={t("certifications.fields.issuerPlaceholder")}
            aria-label={t("certifications.fields.issuer")}
            maxLength={PROFILE_LIMITS.issuer}
            aria-invalid={!!errors.issuer}
            className={cn(BORDERLESS_INPUT_CLASS, "h-8 text-[15px] text-foreground/85")}
            {...form.register("issuer")}
          />
          <FieldError errors={[errors.issuer && { message: issueMessage(errors.issuer.message, "certification.issuer") }]} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2 pb-3 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:[&>*]:shrink-0">
          {monthPill(
            "issueMonth",
            latestIssueMonth,
            <CalendarIcon aria-hidden="true" />,
            t("certifications.fields.issueMonth"),
            "certifications.fields.issuedValue",
          )}
          {monthPill(
            "expiryMonth",
            latestExpiryMonth,
            <CalendarClockIcon aria-hidden="true" />,
            t("certifications.fields.expiryMonth"),
            "certifications.fields.expiresValue",
          )}
          <label
            data-invalid={!!errors.credentialUrl}
            className={cn(PROPERTY_PILL_CLASS, "max-w-72 cursor-text focus-within:ring-2 focus-within:ring-ring/50")}
          >
            <Link2Icon aria-hidden="true" />
            <input
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder={t("certifications.fields.credentialUrl")}
              aria-label={t("certifications.fields.credentialUrl")}
              maxLength={PROFILE_LIMITS.url}
              className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
              {...form.register("credentialUrl")}
            />
          </label>
        </div>
        {pillErrors.length > 0 ? <FieldError className="px-5 pb-2 max-sm:px-4" errors={pillErrors} /> : null}

        <EntryDialogFooter
          kind="certification"
          assist={assist}
          isNew={editor.isNew}
          createMore={editor.createMore}
          onCreateMoreChange={editor.setCreateMore}
          onCancel={editor.requestClose}
        />
      </form>
    </ProfileEntryDialog>
  )
}
