"use client"

import { Controller } from "react-hook-form"
import { FormMessage } from "@/components/shared/form-message"
import { PasswordInput } from "@/components/shared/password-input"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { RESET_PASSWORD_COPY, VERIFY_CODE_COPY } from "@/modules/identity/constants/copy"
import type { useResetPassword } from "@/modules/identity/hooks/use-reset-password"
import { CodeInput } from "@/modules/identity/ui/components/code-input"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type ResetPasswordFormProps = ReturnType<typeof useResetPassword>

export function ResetPasswordForm({ form, onSubmit, isPending, formError }: ResetPasswordFormProps) {
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormMessage message={formError} />
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.otp} className="gap-3">
          <FieldLabel htmlFor="reset-password-otp">{VERIFY_CODE_COPY.codeLabel}</FieldLabel>
          <Controller
            control={form.control}
            name="otp"
            render={({ field }) => (
              <CodeInput
                id="reset-password-otp"
                autoFocus
                value={field.value}
                onChange={field.onChange}
                isInvalid={!!errors.otp}
                disabled={isPending}
                describedBy="reset-password-otp-hint"
              />
            )}
          />
          <FieldDescription id="reset-password-otp-hint">{VERIFY_CODE_COPY.codeHint}</FieldDescription>
          <FieldError errors={[errors.otp]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="reset-password-password">{RESET_PASSWORD_COPY.passwordLabel}</FieldLabel>
          <PasswordInput
            id="reset-password-password"
            autoComplete="new-password"
            placeholder={RESET_PASSWORD_COPY.passwordPlaceholder}
            aria-invalid={!!errors.password}
            aria-describedby="reset-password-hint"
            disabled={isPending}
            {...form.register("password")}
          />
          {errors.password ? (
            <FieldError errors={[errors.password]} />
          ) : (
            <FieldDescription id="reset-password-hint">{RESET_PASSWORD_COPY.passwordHint}</FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="reset-password-confirm">{RESET_PASSWORD_COPY.confirmPasswordLabel}</FieldLabel>
          <PasswordInput
            id="reset-password-confirm"
            autoComplete="new-password"
            placeholder={RESET_PASSWORD_COPY.confirmPasswordPlaceholder}
            aria-invalid={!!errors.confirmPassword}
            disabled={isPending}
            {...form.register("confirmPassword")}
          />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>
      </FieldGroup>
      <SubmitButton isPending={isPending} label={RESET_PASSWORD_COPY.submit} pendingLabel={RESET_PASSWORD_COPY.pending} />
    </form>
  )
}
