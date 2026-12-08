"use client"

import { useCallback, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import { authClient } from "@/modules/identity/client/auth-client"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"

export function useSignOut() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const signOut = useCallback(() => {
    startTransition(async () => {
      await authClient.signOut()
      router.replace(AUTH_ROUTES.signIn)
      router.refresh()
    })
  }, [router])

  return { signOut, isPending }
}
