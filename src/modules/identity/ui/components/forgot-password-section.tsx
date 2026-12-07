"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { sendPasswordResetCode } from "@/modules/identity/client/auth-requests"
import { FORGOT_PASSWORD_COPY, RESET_PASSWORD_COPY, VERIFY_CODE_COPY } from "@/modules/identity/constants/copy"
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
  const resetPassword = useResetPassword({ email })
  const resendCode = useResendCode({ send: () => sendPasswordResetCode(email) })

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={RESET_PASSWORD_COPY.eyebrow}
        title={RESET_PASSWORD_COPY.title}
        description={RESET_PASSWORD_COPY.description(email)}
      />
      <div className="flex flex-col gap-5">
        <ResetPasswordForm {...resetPassword} />
        <ResendCodeButton {...resendCode} />
      </div>
      <Button type="button" variant="ghost" className="h-10 w-full rounded-md" onClick={onBack}>
        {VERIFY_CODE_COPY.wrongEmail}
      </Button>
    </div>
  )
}

export function ForgotPasswordSection() {
  const [email, setEmail] = useState<string | null>(null)
  const forgotPassword = useForgotPassword({ onSent: (recipient) => setEmail(recipient.email) })

  if (email) {
    return <ResetPasswordStep email={email} onBack={() => setEmail(null)} />
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={FORGOT_PASSWORD_COPY.eyebrow}
        title={FORGOT_PASSWORD_COPY.title}
        description={FORGOT_PASSWORD_COPY.description}
      />
      <ForgotPasswordForm {...forgotPassword} />
      <AuthFooterLink
        prompt={FORGOT_PASSWORD_COPY.footerPrompt}
        action={FORGOT_PASSWORD_COPY.footerAction}
        href={AUTH_ROUTES.signIn}
      />
    </div>
  )
}
