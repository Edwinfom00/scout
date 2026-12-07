"use client"

import { useTranslations } from "next-intl"
import type { useForgotPassword } from "@/modules/identity/hooks/use-forgot-password"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type ForgotPasswordFormProps = ReturnType<typeof useForgotPassword>

export function ForgotPasswordForm({ form, onSubmit, isPending, formError }: ForgotPasswordFormProps) {
  const t = useTranslations("auth.forgotPassword")
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthFormMessage message={formError} />
      <EmailField
        id="forgot-password-email"
        autoFocus
        error={errors.email}
        disabled={isPending}
        {...form.register("email")}
      />
      <SubmitButton isPending={isPending} label={t("submit")} pendingLabel={t("pending")} />
    </form>
  )
}
