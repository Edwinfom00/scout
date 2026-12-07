"use client"

import { useState, useTransition } from "react"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { signInWithProvider } from "@/modules/identity/client/auth-requests"
import type { AuthSocialProvider } from "@/modules/identity/constants/auth"

export function useSocialSignIn() {
  const [isPending, startTransition] = useTransition()
  const [pendingProvider, setPendingProvider] = useState<AuthSocialProvider | null>(null)
  const [error, setError] = useState<AuthErrorMessage | null>(null)

  function signInWith(provider: AuthSocialProvider) {
    setError(null)
    setPendingProvider(provider)
    startTransition(async () => {
      const result = await signInWithProvider(provider)
      if (result.ok) return

      setPendingProvider(null)
      setError(result.message)
    })
  }

  return { signInWith, isPending, pendingProvider, error }
}
