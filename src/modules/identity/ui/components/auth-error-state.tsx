"use client"

import { useEffect } from "react"
import { RotateCwIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useErrorBoundary } from "@/components/shared/error-boundary"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"

export function AuthErrorState() {
  const boundary = useErrorBoundary()
  const t = useTranslations("auth")

  useEffect(() => {
    if (boundary?.error) console.error("[identity:view]", boundary.error)
  }, [boundary?.error])

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={t("state.errorEyebrow")}
        title={t("state.errorTitle")}
        description={t("state.errorDescription")}
      />
      <div className="flex flex-col gap-2">
        {boundary ? (
          <Button type="button" className="h-10 w-full rounded-md" onClick={() => boundary.retry()}>
            <RotateCwIcon data-icon="inline-start" />
            {t("state.retry")}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          className="h-10 w-full rounded-md"
          nativeButton={false}
          render={<Link href={AUTH_ROUTES.signIn} />}
        >
          {t("shared.backToSignIn")}
        </Button>
      </div>
    </div>
  )
}
