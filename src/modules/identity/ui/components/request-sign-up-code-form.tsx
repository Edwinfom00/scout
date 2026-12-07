"use client"

import { useTranslations } from "next-intl"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { useRequestSignUpCode } from "@/modules/identity/hooks/use-request-sign-up-code"
import { AuthFieldError } from "@/modules/identity/ui/components/auth-field-error"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type RequestSignUpCodeFormProps = ReturnType<typeof useRequestSignUpCode>

export function RequestSignUpCodeForm({ form, onSubmit, isPending, formError }: RequestSignUpCodeFormProps) {
  const t = useTranslations("auth.signUp")
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthFormMessage message={formError} />
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="sign-up-name">{t("nameLabel")}</FieldLabel>
          <Input
            id="sign-up-name"
            autoComplete="name"
            placeholder={t("namePlaceholder")}
            className="h-10 rounded-md"
            aria-invalid={!!errors.name}
            disabled={isPending}
            {...form.register("name")}
          />
          <AuthFieldError error={errors.name} />
        </Field>
        <EmailField id="sign-up-email" error={errors.email} disabled={isPending} {...form.register("email")} />
      </FieldGroup>
      <SubmitButton isPending={isPending} label={t("submit")} pendingLabel={t("pending")} />
    </form>
  )
}
