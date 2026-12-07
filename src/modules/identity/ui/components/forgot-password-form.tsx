"use client"

import { FormMessage } from "@/components/shared/form-message"
import { FORGOT_PASSWORD_COPY } from "@/modules/identity/constants/copy"
import type { useForgotPassword } from "@/modules/identity/hooks/use-forgot-password"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type ForgotPasswordFormProps = ReturnType<typeof useForgotPassword>

export function ForgotPasswordForm({ form, onSubmit, isPending, formError }: ForgotPasswordFormProps) {
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormMessage message={formError} />
      <EmailField
        id="forgot-password-email"
        autoFocus
        error={errors.email}
        disabled={isPending}
        {...form.register("email")}
      />
      <SubmitButton
        isPending={isPending}
        label={FORGOT_PASSWORD_COPY.submit}
        pendingLabel={FORGOT_PASSWORD_COPY.pending}
      />
    </form>
  )
}
