"use client"

import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { EMPLOYMENT_TYPES, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import type { EntryForm } from "@/modules/settings/hooks/use-entry-form"
import {
  FORM_CONTROL_CLASS,
  FormField,
  SettingsFormDialog,
} from "@/modules/settings/ui/components/settings-form-dialog"

const GRID_CLASS = "grid gap-4 sm:grid-cols-2"

function useEntryCopy() {
  return useTranslations("settings.entries")
}

function EntryShell<Section extends "experiences" | "education" | "projects" | "certifications">({
  editor,
  section,
  children,
}: {
  editor: EntryForm<Section>
  section: Section
  children: React.ReactNode
}) {
  const t = useEntryCopy()
  return (
    <SettingsFormDialog
      open={editor.isOpen}
      title={editor.isNew ? t(`${section}.addTitle` as never) : t(`${section}.editTitle` as never)}
      description={t(`${section}.description` as never)}
      isDirty={editor.form.formState.isDirty}
      isPending={editor.isPending}
      error={editor.error}
      onClose={editor.close}
      onSubmit={editor.onSubmit}
      onDelete={editor.isNew ? undefined : editor.remove}
    >
      {children}
    </SettingsFormDialog>
  )
}

export function ExperienceEntryDialog({ editor }: { editor: EntryForm<"experiences"> }) {
  const t = useEntryCopy()
  const { form, isPending } = editor
  const errors = form.formState.errors
  const current = useWatch({ control: form.control, name: "current" })

  return (
    <EntryShell editor={editor} section="experiences">
      <FormField id="experience-title" label={t("fields.title")} error={errors.title?.message}>
        <Input
          id="experience-title"
          autoComplete="organization-title"
          maxLength={PROFILE_LIMITS.title}
          aria-invalid={Boolean(errors.title)}
          disabled={isPending}
          className={FORM_CONTROL_CLASS}
          {...form.register("title")}
        />
      </FormField>
      <div className={GRID_CLASS}>
        <FormField id="experience-organization" label={t("fields.organization")} error={errors.organization?.message}>
          <Input
            id="experience-organization"
            autoComplete="organization"
            maxLength={PROFILE_LIMITS.organization}
            aria-invalid={Boolean(errors.organization)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("organization")}
          />
        </FormField>
        <FormField id="experience-type" label={t("fields.employmentType")} error={errors.employmentType?.message}>
          <NativeSelect
            id="experience-type"
            className="w-full [&_select]:h-10 [&_select]:rounded-md"
            aria-invalid={Boolean(errors.employmentType)}
            disabled={isPending}
            {...form.register("employmentType")}
          >
            <NativeSelectOption value="">{t("fields.notSpecified")}</NativeSelectOption>
            {EMPLOYMENT_TYPES.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {t(`employmentTypes.${type}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <FormField id="experience-location" label={t("fields.location")} error={errors.location?.message}>
        <Input
          id="experience-location"
          maxLength={PROFILE_LIMITS.location}
          aria-invalid={Boolean(errors.location)}
          disabled={isPending}
          className={FORM_CONTROL_CLASS}
          {...form.register("location")}
        />
      </FormField>
      <div className="flex items-center gap-2">
        <Switch
          id="experience-current"
          checked={Boolean(current)}
          disabled={isPending}
          onCheckedChange={(checked) => form.setValue("current", checked, { shouldDirty: true })}
        />
        <Label htmlFor="experience-current" className="text-sm font-normal">
          {t("fields.current")}
        </Label>
      </div>
      <div className={GRID_CLASS}>
        <FormField id="experience-start" label={t("fields.startMonth")} error={errors.startMonth?.message}>
          <Input
            id="experience-start"
            type="month"
            aria-invalid={Boolean(errors.startMonth)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("startMonth")}
          />
        </FormField>
        {current ? null : (
          <FormField id="experience-end" label={t("fields.endMonth")} error={errors.endMonth?.message}>
            <Input
              id="experience-end"
              type="month"
              aria-invalid={Boolean(errors.endMonth)}
              disabled={isPending}
              className={FORM_CONTROL_CLASS}
              {...form.register("endMonth")}
            />
          </FormField>
        )}
      </div>
      <FormField id="experience-summary" label={t("fields.summary")} error={errors.summary?.message}>
        <Textarea
          id="experience-summary"
          rows={5}
          maxLength={PROFILE_LIMITS.summary}
          aria-invalid={Boolean(errors.summary)}
          disabled={isPending}
          className="rounded-md"
          {...form.register("summary")}
        />
      </FormField>
    </EntryShell>
  )
}

export function EducationEntryDialog({ editor }: { editor: EntryForm<"education"> }) {
  const t = useEntryCopy()
  const { form, isPending } = editor
  const errors = form.formState.errors

  return (
    <EntryShell editor={editor} section="education">
      <FormField id="education-institution" label={t("fields.institution")} error={errors.institution?.message}>
        <Input
          id="education-institution"
          maxLength={PROFILE_LIMITS.institution}
          aria-invalid={Boolean(errors.institution)}
          disabled={isPending}
          className={FORM_CONTROL_CLASS}
          {...form.register("institution")}
        />
      </FormField>
      <div className={GRID_CLASS}>
        <FormField id="education-qualification" label={t("fields.qualification")} error={errors.qualification?.message}>
          <Input
            id="education-qualification"
            maxLength={PROFILE_LIMITS.qualification}
            aria-invalid={Boolean(errors.qualification)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("qualification")}
          />
        </FormField>
        <FormField id="education-field" label={t("fields.fieldOfStudy")} error={errors.fieldOfStudy?.message}>
          <Input
            id="education-field"
            maxLength={PROFILE_LIMITS.fieldOfStudy}
            aria-invalid={Boolean(errors.fieldOfStudy)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("fieldOfStudy")}
          />
        </FormField>
      </div>
      <div className={GRID_CLASS}>
        <FormField id="education-start" label={t("fields.startYear")} error={errors.startYear?.message}>
          <Input
            id="education-start"
            inputMode="numeric"
            maxLength={4}
            placeholder="2019"
            aria-invalid={Boolean(errors.startYear)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("startYear")}
          />
        </FormField>
        <FormField id="education-end" label={t("fields.endYear")} error={errors.endYear?.message}>
          <Input
            id="education-end"
            inputMode="numeric"
            maxLength={4}
            placeholder="2023"
            aria-invalid={Boolean(errors.endYear)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("endYear")}
          />
        </FormField>
      </div>
    </EntryShell>
  )
}

export function ProjectEntryDialog({ editor }: { editor: EntryForm<"projects"> }) {
  const t = useEntryCopy()
  const { form, isPending } = editor
  const errors = form.formState.errors

  return (
    <EntryShell editor={editor} section="projects">
      <div className={GRID_CLASS}>
        <FormField id="project-name" label={t("fields.projectName")} error={errors.name?.message}>
          <Input
            id="project-name"
            maxLength={PROFILE_LIMITS.projectName}
            aria-invalid={Boolean(errors.name)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("name")}
          />
        </FormField>
        <FormField id="project-role" label={t("fields.projectRole")} error={errors.role?.message}>
          <Input
            id="project-role"
            maxLength={PROFILE_LIMITS.projectRole}
            aria-invalid={Boolean(errors.role)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("role")}
          />
        </FormField>
      </div>
      <FormField id="project-url" label={t("fields.url")} error={errors.url?.message}>
        <Input
          id="project-url"
          type="url"
          inputMode="url"
          placeholder="https://"
          aria-invalid={Boolean(errors.url)}
          disabled={isPending}
          className={FORM_CONTROL_CLASS}
          {...form.register("url")}
        />
      </FormField>
      <div className={GRID_CLASS}>
        <FormField id="project-start" label={t("fields.startMonth")} error={errors.startMonth?.message}>
          <Input
            id="project-start"
            type="month"
            aria-invalid={Boolean(errors.startMonth)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("startMonth")}
          />
        </FormField>
        <FormField id="project-end" label={t("fields.endMonth")} error={errors.endMonth?.message}>
          <Input
            id="project-end"
            type="month"
            aria-invalid={Boolean(errors.endMonth)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("endMonth")}
          />
        </FormField>
      </div>
      <FormField id="project-summary" label={t("fields.summary")} error={errors.summary?.message}>
        <Textarea
          id="project-summary"
          rows={4}
          maxLength={PROFILE_LIMITS.summary}
          aria-invalid={Boolean(errors.summary)}
          disabled={isPending}
          className="rounded-md"
          {...form.register("summary")}
        />
      </FormField>
    </EntryShell>
  )
}

export function CertificationEntryDialog({ editor }: { editor: EntryForm<"certifications"> }) {
  const t = useEntryCopy()
  const { form, isPending } = editor
  const errors = form.formState.errors

  return (
    <EntryShell editor={editor} section="certifications">
      <div className={GRID_CLASS}>
        <FormField id="certification-name" label={t("fields.certificationName")} error={errors.name?.message}>
          <Input
            id="certification-name"
            maxLength={PROFILE_LIMITS.certificationName}
            aria-invalid={Boolean(errors.name)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("name")}
          />
        </FormField>
        <FormField id="certification-issuer" label={t("fields.issuer")} error={errors.issuer?.message}>
          <Input
            id="certification-issuer"
            maxLength={PROFILE_LIMITS.issuer}
            aria-invalid={Boolean(errors.issuer)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("issuer")}
          />
        </FormField>
      </div>
      <div className={GRID_CLASS}>
        <FormField id="certification-issued" label={t("fields.issueMonth")} error={errors.issueMonth?.message}>
          <Input
            id="certification-issued"
            type="month"
            aria-invalid={Boolean(errors.issueMonth)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("issueMonth")}
          />
        </FormField>
        <FormField id="certification-expiry" label={t("fields.expiryMonth")} error={errors.expiryMonth?.message}>
          <Input
            id="certification-expiry"
            type="month"
            aria-invalid={Boolean(errors.expiryMonth)}
            disabled={isPending}
            className={FORM_CONTROL_CLASS}
            {...form.register("expiryMonth")}
          />
        </FormField>
      </div>
      <FormField id="certification-url" label={t("fields.credentialUrl")} error={errors.credentialUrl?.message}>
        <Input
          id="certification-url"
          type="url"
          inputMode="url"
          placeholder="https://"
          aria-invalid={Boolean(errors.credentialUrl)}
          disabled={isPending}
          className={FORM_CONTROL_CLASS}
          {...form.register("credentialUrl")}
        />
      </FormField>
    </EntryShell>
  )
}
