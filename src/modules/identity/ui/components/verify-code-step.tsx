"use client"

import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { sendSignInCode } from "@/modules/identity/client/auth-requests"
import { AUTH_MESSAGE_VALUES } from "@/modules/identity/constants/messages"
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
  const t = useTranslations("auth.verifyCode")
  const verifyCode = useVerifyCode({ email, name })
  const resendCode = useResendCode({ send: () => sendSignInCode(email) })

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description", { ...AUTH_MESSAGE_VALUES, email })}
      />
      <div className="flex flex-col gap-5">
        <VerifyCodeForm {...verifyCode} />
        <ResendCodeButton {...resendCode} />
      </div>
      <Button type="button" variant="ghost" className="h-10 w-full rounded-md" onClick={onBack}>
        {t("wrongEmail")}
      </Button>
    </div>
  )
}
