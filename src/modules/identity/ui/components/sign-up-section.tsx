"use client"

import { useState } from "react"
import { SIGN_UP_COPY } from "@/modules/identity/constants/copy"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { useRequestSignUpCode } from "@/modules/identity/hooks/use-request-sign-up-code"
import { AuthFooterLink } from "@/modules/identity/ui/components/auth-footer-link"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { RequestSignUpCodeForm } from "@/modules/identity/ui/components/request-sign-up-code-form"
import { SocialSignInButtons } from "@/modules/identity/ui/components/social-sign-in-buttons"
import { VerifyCodeStep } from "@/modules/identity/ui/components/verify-code-step"

type Recipient = { email: string; name: string }

export function SignUpSection() {
  const [recipient, setRecipient] = useState<Recipient | null>(null)
  const requestCode = useRequestSignUpCode({ onSent: setRecipient })

  if (recipient) {
    return <VerifyCodeStep email={recipient.email} name={recipient.name} onBack={() => setRecipient(null)} />
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader eyebrow={SIGN_UP_COPY.eyebrow} title={SIGN_UP_COPY.title} description={SIGN_UP_COPY.description} />
      <div className="flex flex-col gap-6">
        <SocialSignInButtons />
        <RequestSignUpCodeForm {...requestCode} />
      </div>
      <AuthFooterLink prompt={SIGN_UP_COPY.footerPrompt} action={SIGN_UP_COPY.footerAction} href={AUTH_ROUTES.signIn} />
    </div>
  )
}
