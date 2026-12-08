"use client"

import { ArrowRightIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Controller } from "react-hook-form"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import type { useAcknowledgeNotice } from "@/modules/onboarding/hooks/use-acknowledge-notice"

type AcknowledgeNoticeFormProps = ReturnType<typeof useAcknowledgeNotice>

export function AcknowledgeNoticeForm({ form, onSubmit, isPending, formError }: AcknowledgeNoticeFormProps) {
  const t = useTranslations("onboarding")
  const error = form.formState.errors.affirmed

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5 border-t pt-8"
    >
      <FormMessage message={formError ? t(`errors.${formError}`) : null} />
      <Controller
        control={form.control}
        name="affirmed"
        render={({ field }) => (
          <Field
            orientation="horizontal"
            data-invalid={!!error}
            className="gap-3"
          >
            <Checkbox
              id="acknowledge-notice"
              name={field.name}
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              onBlur={field.onBlur}
              inputRef={field.ref}
              disabled={isPending}
              aria-invalid={!!error}
              aria-describedby="acknowledge-notice-hint"
            />
            <FieldContent>
              <FieldLabel htmlFor="acknowledge-notice" className="leading-5 font-medium">
                {t("acknowledge.label")}
              </FieldLabel>
              <FieldDescription id="acknowledge-notice-hint" className="text-xs">{t("acknowledge.hint")}</FieldDescription>
              <FieldError errors={[error && { message: t("validation.acknowledgementRequired") }]} />
            </FieldContent>
          </Field>
        )}
      />
      <Button type="submit" className="h-10 w-full rounded-md" disabled={isPending} aria-busy={isPending}>
        {isPending ? <Spinner data-icon="inline-start" /> : null}
        {isPending ? t("acknowledge.pending") : t("acknowledge.submit")}
        {isPending ? null : <ArrowRightIcon data-icon="inline-end" />}
      </Button>
    </form>
  )
}
