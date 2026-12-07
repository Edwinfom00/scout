"use client"

import { useTranslations } from "next-intl"
import { Controller } from "react-hook-form"
import { PasswordInput } from "@/components/shared/password-input"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AUTH_MESSAGE_VALUES } from "@/modules/identity/constants/messages"
import type { useResetPassword } from "@/modules/identity/hooks/use-reset-password"
import { AuthFieldError } from "@/modules/identity/ui/components/auth-field-error"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"
import { CodeInput } from "@/modules/identity/ui/components/code-input"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type ResetPasswordFormProps = ReturnType<typeof useResetPassword>

export function ResetPasswordForm({ form, onSubmit, isPending, formError }: ResetPasswordFormProps) {
  const t = useTranslations("auth")
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthFormMessage message={formError} />
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.otp} className="gap-3">
          <FieldLabel htmlFor="reset-password-otp">{t("verifyCode.codeLabel")}</FieldLabel>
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
          <FieldDescription id="reset-password-otp-hint">
            {t("verifyCode.codeHint", AUTH_MESSAGE_VALUES)}
          </FieldDescription>
          <AuthFieldError error={errors.otp} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="reset-password-password">{t("resetPassword.passwordLabel")}</FieldLabel>
          <PasswordInput
            id="reset-password-password"
            autoComplete="new-password"
            placeholder={t("resetPassword.passwordPlaceholder", AUTH_MESSAGE_VALUES)}
            aria-invalid={!!errors.password}
            aria-describedby="reset-password-hint"
            disabled={isPending}
            {...form.register("password")}
          />
          {errors.password ? (
            <AuthFieldError error={errors.password} />
          ) : (
            <FieldDescription id="reset-password-hint">
              {t("resetPassword.passwordHint", AUTH_MESSAGE_VALUES)}
            </FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="reset-password-confirm">{t("resetPassword.confirmPasswordLabel")}</FieldLabel>
          <PasswordInput
            id="reset-password-confirm"
            autoComplete="new-password"
            placeholder={t("resetPassword.confirmPasswordPlaceholder")}
            aria-invalid={!!errors.confirmPassword}
            disabled={isPending}
            {...form.register("confirmPassword")}
          />
          <AuthFieldError error={errors.confirmPassword} />
        </Field>
      </FieldGroup>
      <SubmitButton
        isPending={isPending}
        label={t("resetPassword.submit")}
        pendingLabel={t("resetPassword.pending")}
      />
    </form>
  )
}
