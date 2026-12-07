"use client"

import { useCallback } from "react"
import { useRouter } from "@/i18n/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"

export function useCompleteSignIn() {
  const router = useRouter()

  return useCallback(() => {
    router.replace(AUTH_ROUTES.afterSignIn)
    router.refresh()
  }, [router])
}
