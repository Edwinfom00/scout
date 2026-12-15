"use client"

import { useState } from "react"
import type { FeedbackKind, FeedbackOutcome, MatchingError, MatchingResult, OpportunityUserState } from "@/modules/matching/@types"
import {
  beginFeedback,
  beginUndo,
  initialFeedbackView,
  isBusy,
  rejectFeedback,
  rejectUndo,
  resolveFeedback,
  resolveUndo,
} from "@/modules/matching/hooks/feedback-state"
import {
  dismissOpportunity,
  recordOpportunityFeedback,
  retractOpportunityFeedback,
  saveOpportunity,
} from "@/modules/matching/server/actions"

export type FeedbackError = MatchingError | "generic"

function send(opportunityId: string, kind: FeedbackKind): Promise<MatchingResult<FeedbackOutcome>> {
  if (kind === "saved") return saveOpportunity({ opportunityId })
  if (kind === "dismissed") return dismissOpportunity({ opportunityId })
  return recordOpportunityFeedback({ opportunityId, kind })
}

type UseOpportunityFeedbackOptions = {
  opportunityId: string
  state: OpportunityUserState
  interested?: boolean
  onChange?: () => void
}

export function useOpportunityFeedback({ opportunityId, state, interested = false, onChange }: UseOpportunityFeedbackOptions) {
  const [view, setView] = useState(() => initialFeedbackView(state, interested))
  const [error, setError] = useState<FeedbackError | null>(null)

  const record = async (kind: FeedbackKind) => {
    if (isBusy(view)) return
    setError(null)
    setView((current) => beginFeedback(current, kind))
    try {
      const result = await send(opportunityId, kind)
      if (!result.ok) {
        setView(rejectFeedback)
        setError(result.error)
        return
      }
      setView((current) =>
        resolveFeedback(current, {
          feedbackId: result.value.feedback.id,
          kind,
          state: result.value.state.state,
          interested: result.value.state.interested,
        }),
      )
      onChange?.()
    } catch {
      setView(rejectFeedback)
      setError("generic")
    }
  }

  const undo = async () => {
    const last = view.lastFeedback
    if (isBusy(view) || last === null) return
    setError(null)
    setView(beginUndo)
    try {
      const result = await retractOpportunityFeedback({ feedbackId: last.id })
      if (!result.ok) {
        setView(rejectUndo)
        setError(result.error)
        return
      }
      setView((current) => resolveUndo(current, { state: result.value.state.state, interested: result.value.state.interested }))
      onChange?.()
    } catch {
      setView(rejectUndo)
      setError("generic")
    }
  }

  return { view, error, record, undo, dismissError: () => setError(null) }
}
