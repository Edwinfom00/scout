"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { sendPasswordResetCode } from "@/modules/identity/client/auth-requests"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { useForgotPassword } from "@/modules/identity/hooks/use-forgot-password"
import { useResendCode } from "@/modules/identity/hooks/use-resend-code"
import { useResetPassword } from "@/modules/identity/hooks/use-reset-password"
import { AuthFooterLink } from "@/modules/identity/ui/components/auth-footer-link"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { ForgotPasswordForm } from "@/modules/identity/ui/components/forgot-password-form"
import { ResendCodeButton } from "@/modules/identity/ui/components/resend-code-button"
import { ResetPasswordForm } from "@/modules/identity/ui/components/reset-password-form"

type ResetPasswordStepProps = {
  email: string
  onBack: () => void
}

function ResetPasswordStep({ email, onBack }: ResetPasswordStepProps) {
  const t = useTranslations("auth")
  const resetPassword = useResetPassword({ email })
  const resendCode = useResendCode({ send: () => sendPasswordResetCode(email) })

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={t("resetPassword.eyebrow")}
        title={t("resetPassword.title")}
        description={t("resetPassword.description", { email })}
      />
      <div className="flex flex-col gap-5">
        <ResetPasswordForm {...resetPassword} />
        <ResendCodeButton {...resendCode} />
      </div>
      <Button type="button" variant="ghost" className="h-10 w-full rounded-md" onClick={onBack}>
        {t("verifyCode.wrongEmail")}
      </Button>
    </div>
  )
}

export function ForgotPasswordSection() {
  const t = useTranslations("auth.forgotPassword")
  const [email, setEmail] = useState<string | null>(null)
  const forgotPassword = useForgotPassword({ onSent: (recipient) => setEmail(recipient.email) })

  if (email) {
    return <ResetPasswordStep email={email} onBack={() => setEmail(null)} />
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
      <ForgotPasswordForm {...forgotPassword} />
      <AuthFooterLink prompt={t("footerPrompt")} action={t("footerAction")} href={AUTH_ROUTES.signIn} />
    </div>
  )
}
