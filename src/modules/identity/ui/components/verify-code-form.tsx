"use client"

import { FormMessage } from "@/components/shared/form-message"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { VERIFY_CODE_COPY } from "@/modules/identity/constants/copy"
import type { useVerifyCode } from "@/modules/identity/hooks/use-verify-code"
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
  const { errors } = form.formState
  const isInvalid = !!errors.otp

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormMessage message={formError} />
      <Field data-invalid={isInvalid} className="gap-3">
        <FieldLabel htmlFor="verify-code-otp">{VERIFY_CODE_COPY.codeLabel}</FieldLabel>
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
        <FieldDescription id="verify-code-hint">{VERIFY_CODE_COPY.codeHint}</FieldDescription>
        <FieldError errors={[errors.otp]} />
      </Field>
      <SubmitButton isPending={isPending} label={VERIFY_CODE_COPY.submit} pendingLabel={VERIFY_CODE_COPY.pending} />
    </form>
  )
}
