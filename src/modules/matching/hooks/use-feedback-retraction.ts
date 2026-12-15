"use client"

import { useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import type { MatchingError } from "@/modules/matching/@types"
import { retractOpportunityFeedback } from "@/modules/matching/server/actions"

export function useFeedbackRetraction() {
  const router = useRouter()
  const [retractingId, setRetractingId] = useState<string | null>(null)
  const [error, setError] = useState<MatchingError | "generic" | null>(null)
  const [, startRetracting] = useTransition()

  const retract = (feedbackId: string) => {
    if (retractingId !== null) return
    setError(null)
    setRetractingId(feedbackId)
    startRetracting(async () => {
      try {
        const result = await retractOpportunityFeedback({ feedbackId })
        if (!result.ok) setError(result.error)
        else router.refresh()
      } catch {
        setError("generic")
      } finally {
        setRetractingId(null)
      }
    })
  }

  return { retract, retractingId, error }
}
