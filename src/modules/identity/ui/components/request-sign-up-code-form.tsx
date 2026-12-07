"use client"

import { FormMessage } from "@/components/shared/form-message"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SIGN_UP_COPY } from "@/modules/identity/constants/copy"
import type { useRequestSignUpCode } from "@/modules/identity/hooks/use-request-sign-up-code"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type RequestSignUpCodeFormProps = ReturnType<typeof useRequestSignUpCode>

export function RequestSignUpCodeForm({ form, onSubmit, isPending, formError }: RequestSignUpCodeFormProps) {
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormMessage message={formError} />
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="sign-up-name">{SIGN_UP_COPY.nameLabel}</FieldLabel>
          <Input
            id="sign-up-name"
            autoComplete="name"
            placeholder={SIGN_UP_COPY.namePlaceholder}
            className="h-10 rounded-md"
            aria-invalid={!!errors.name}
            disabled={isPending}
            {...form.register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>
        <EmailField id="sign-up-email" error={errors.email} disabled={isPending} {...form.register("email")} />
      </FieldGroup>
      <SubmitButton isPending={isPending} label={SIGN_UP_COPY.submit} pendingLabel={SIGN_UP_COPY.pending} />
    </form>
  )
}
