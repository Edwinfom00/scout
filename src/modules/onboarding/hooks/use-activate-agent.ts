"use client"

import { useState, useTransition } from "react"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { useRouter } from "@/i18n/navigation"
import type { ActivationReceipt, ActivationStageError } from "@/modules/onboarding/@types"
import { activateAgent } from "@/modules/onboarding/server/actions"

type ActivationFailure = ActivationStageError | "generic"

export function useActivateAgent() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [receipt, setReceipt] = useState<ActivationReceipt | null>(null)
  const [failure, setFailure] = useState<ActivationFailure | null>(null)

  const activate = () => {
    setFailure(null)
    startTransition(async () => {
      try {
        const result = await activateAgent()
        if (!result.ok) {
          setFailure(result.error)
          if (result.error === "not_ready" || result.error === "stage_locked") router.refresh()
          return
        }
        setReceipt(result.receipt)
      } catch {
        setFailure("generic")
      }
    })
  }

  const finish = () => router.replace(WORKSPACE_ROUTES.overview)

  return { activate, finish, receipt, failure, isPending }
}
