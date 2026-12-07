"use client"

import { useState } from "react"
import { SIGN_IN_CODE_COPY } from "@/modules/identity/constants/copy"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { useRequestSignInCode } from "@/modules/identity/hooks/use-request-sign-in-code"
import { AuthFooterLink } from "@/modules/identity/ui/components/auth-footer-link"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { RequestSignInCodeForm } from "@/modules/identity/ui/components/request-sign-in-code-form"
import { VerifyCodeStep } from "@/modules/identity/ui/components/verify-code-step"

export function SignInCodeSection() {
  const [email, setEmail] = useState<string | null>(null)
  const requestCode = useRequestSignInCode({ onSent: (recipient) => setEmail(recipient.email) })

  if (email) {
    return <VerifyCodeStep email={email} onBack={() => setEmail(null)} />
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={SIGN_IN_CODE_COPY.eyebrow}
        title={SIGN_IN_CODE_COPY.title}
        description={SIGN_IN_CODE_COPY.description}
      />
      <RequestSignInCodeForm {...requestCode} />
      <AuthFooterLink
        prompt={SIGN_IN_CODE_COPY.footerPrompt}
        action={SIGN_IN_CODE_COPY.footerAction}
        href={AUTH_ROUTES.signIn}
      />
    </div>
  )
}
