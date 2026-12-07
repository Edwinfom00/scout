"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { useRequestSignUpCode } from "@/modules/identity/hooks/use-request-sign-up-code"
import { AuthFooterLink } from "@/modules/identity/ui/components/auth-footer-link"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { RequestSignUpCodeForm } from "@/modules/identity/ui/components/request-sign-up-code-form"
import { SocialSignInButtons } from "@/modules/identity/ui/components/social-sign-in-buttons"
import { VerifyCodeStep } from "@/modules/identity/ui/components/verify-code-step"

type Recipient = { email: string; name: string }

export function SignUpSection() {
  const t = useTranslations("auth.signUp")
  const [recipient, setRecipient] = useState<Recipient | null>(null)
  const requestCode = useRequestSignUpCode({ onSent: setRecipient })

  if (recipient) {
    return <VerifyCodeStep email={recipient.email} name={recipient.name} onBack={() => setRecipient(null)} />
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
      <div className="flex flex-col gap-6">
        <SocialSignInButtons />
        <RequestSignUpCodeForm {...requestCode} />
      </div>
      <AuthFooterLink prompt={t("footerPrompt")} action={t("footerAction")} href={AUTH_ROUTES.signIn} />
    </div>
  )
}
