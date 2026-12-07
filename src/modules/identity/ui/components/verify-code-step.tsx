"use client"

import { Button } from "@/components/ui/button"
import { sendSignInCode } from "@/modules/identity/client/auth-requests"
import { VERIFY_CODE_COPY } from "@/modules/identity/constants/copy"
import { useResendCode } from "@/modules/identity/hooks/use-resend-code"
import { useVerifyCode } from "@/modules/identity/hooks/use-verify-code"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { ResendCodeButton } from "@/modules/identity/ui/components/resend-code-button"
import { VerifyCodeForm } from "@/modules/identity/ui/components/verify-code-form"

type VerifyCodeStepProps = {
  email: string
  name?: string
  onBack: () => void
}

export function VerifyCodeStep({ email, name, onBack }: VerifyCodeStepProps) {
  const verifyCode = useVerifyCode({ email, name })
  const resendCode = useResendCode({ send: () => sendSignInCode(email) })

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={VERIFY_CODE_COPY.eyebrow}
        title={VERIFY_CODE_COPY.title}
        description={VERIFY_CODE_COPY.description(email)}
      />
      <div className="flex flex-col gap-5">
        <VerifyCodeForm {...verifyCode} />
        <ResendCodeButton {...resendCode} />
      </div>
      <Button type="button" variant="ghost" className="h-10 w-full rounded-md" onClick={onBack}>
        {VERIFY_CODE_COPY.wrongEmail}
      </Button>
    </div>
  )
}
