"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { AUTH_MESSAGE_VALUES } from "@/modules/identity/constants/messages"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { useRequestSignInCode } from "@/modules/identity/hooks/use-request-sign-in-code"
import { AuthFooterLink } from "@/modules/identity/ui/components/auth-footer-link"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { RequestSignInCodeForm } from "@/modules/identity/ui/components/request-sign-in-code-form"
import { VerifyCodeStep } from "@/modules/identity/ui/components/verify-code-step"

export function SignInCodeSection() {
  const t = useTranslations("auth.signInCode")
  const [email, setEmail] = useState<string | null>(null)
  const requestCode = useRequestSignInCode({ onSent: (recipient) => setEmail(recipient.email) })

  if (email) {
    return <VerifyCodeStep email={email} onBack={() => setEmail(null)} />
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description", AUTH_MESSAGE_VALUES)}
      />
      <RequestSignInCodeForm {...requestCode} />
      <AuthFooterLink prompt={t("footerPrompt")} action={t("footerAction")} href={AUTH_ROUTES.signIn} />
    </div>
  )
}
