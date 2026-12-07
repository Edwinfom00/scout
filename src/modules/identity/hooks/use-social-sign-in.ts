"use client"

import { useState, useTransition } from "react"
import { useLocale } from "next-intl"
import { getPathname } from "@/i18n/navigation"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { signInWithProvider } from "@/modules/identity/client/auth-requests"
import type { AuthSocialProvider } from "@/modules/identity/constants/auth"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"

export function useSocialSignIn() {
  const locale = useLocale()
  const [isPending, startTransition] = useTransition()
  const [pendingProvider, setPendingProvider] = useState<AuthSocialProvider | null>(null)
  const [error, setError] = useState<AuthErrorMessage | null>(null)

  function signInWith(provider: AuthSocialProvider) {
    setError(null)
    setPendingProvider(provider)
    startTransition(async () => {
      const result = await signInWithProvider(provider, {
        callbackURL: getPathname({ href: AUTH_ROUTES.afterSignIn, locale }),
        errorCallbackURL: getPathname({ href: AUTH_ROUTES.signIn, locale }),
      })
      if (result.ok) return

      setPendingProvider(null)
      setError(result.message)
    })
  }

  return { signInWith, isPending, pendingProvider, error }
}
