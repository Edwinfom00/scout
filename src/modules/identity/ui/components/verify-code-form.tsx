"use client"

import { useTranslations } from "next-intl"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { AUTH_MESSAGE_VALUES } from "@/modules/identity/constants/messages"
import type { useVerifyCode } from "@/modules/identity/hooks/use-verify-code"
import { AuthFieldError } from "@/modules/identity/ui/components/auth-field-error"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"
import { CodeInput } from "@/modules/identity/ui/components/code-input"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type VerifyCodeFormProps = ReturnType<typeof useVerifyCode>

export function VerifyCodeForm({
  form,
  onSubmit,
  isPending,
  formError,
  code,
  onCodeChange,
  onCodeComplete,
}: VerifyCodeFormProps) {
  const t = useTranslations("auth.verifyCode")
  const { errors } = form.formState
  const isInvalid = !!errors.otp

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthFormMessage message={formError} />
      <Field data-invalid={isInvalid} className="gap-3">
        <FieldLabel htmlFor="verify-code-otp">{t("codeLabel")}</FieldLabel>
        <CodeInput
          id="verify-code-otp"
          autoFocus
          value={code}
          onChange={onCodeChange}
          onComplete={onCodeComplete}
          isInvalid={isInvalid}
          disabled={isPending}
          describedBy="verify-code-hint"
        />
        <FieldDescription id="verify-code-hint">{t("codeHint", AUTH_MESSAGE_VALUES)}</FieldDescription>
        <AuthFieldError error={errors.otp} />
      </Field>
      <SubmitButton isPending={isPending} label={t("submit")} pendingLabel={t("pending")} />
    </form>
  )
}
