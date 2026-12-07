"use client"

import { FormMessage } from "@/components/shared/form-message"
import { SIGN_IN_CODE_COPY } from "@/modules/identity/constants/copy"
import type { useRequestSignInCode } from "@/modules/identity/hooks/use-request-sign-in-code"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type RequestSignInCodeFormProps = ReturnType<typeof useRequestSignInCode>

export function RequestSignInCodeForm({ form, onSubmit, isPending, formError }: RequestSignInCodeFormProps) {
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormMessage message={formError} />
      <EmailField
        id="sign-in-code-email"
        autoFocus
        error={errors.email}
        disabled={isPending}
        {...form.register("email")}
      />
      <SubmitButton isPending={isPending} label={SIGN_IN_CODE_COPY.submit} pendingLabel={SIGN_IN_CODE_COPY.pending} />
    </form>
  )
}
