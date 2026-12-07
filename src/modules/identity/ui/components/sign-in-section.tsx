"use client"

import { MailIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { usePasswordSignIn } from "@/modules/identity/hooks/use-password-sign-in"
import { PasswordSignInForm } from "@/modules/identity/ui/components/password-sign-in-form"

export function SignInSection() {
  const t = useTranslations("auth.signIn")
  const passwordSignIn = usePasswordSignIn()

  return (
    <div className="flex flex-col gap-3">
      <PasswordSignInForm {...passwordSignIn} />
      <Button
        variant="ghost"
        className="h-10 w-full rounded-md text-muted-foreground"
        nativeButton={false}
        render={<Link href={AUTH_ROUTES.signInWithCode} />}
      >
        <MailIcon data-icon="inline-start" />
        {t("useCode")}
      </Button>
    </div>
  )
}
