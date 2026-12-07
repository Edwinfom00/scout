"use client"

import { useTranslations } from "next-intl"
import type { useRequestSignInCode } from "@/modules/identity/hooks/use-request-sign-in-code"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type RequestSignInCodeFormProps = ReturnType<typeof useRequestSignInCode>

export function RequestSignInCodeForm({ form, onSubmit, isPending, formError }: RequestSignInCodeFormProps) {
  const t = useTranslations("auth.signInCode")
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthFormMessage message={formError} />
      <EmailField
        id="sign-in-code-email"
        autoFocus
        error={errors.email}
        disabled={isPending}
        {...form.register("email")}
      />
      <SubmitButton isPending={isPending} label={t("submit")} pendingLabel={t("pending")} />
    </form>
  )
}
