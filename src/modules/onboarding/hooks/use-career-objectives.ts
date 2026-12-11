"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import type { CareerObjectivesIssues } from "@/modules/targeting/@types"
import type { CareerObjectivesStageError, CareerObjectivesStageOverview } from "@/modules/onboarding/@types"
import { CAREER_OBJECTIVES_AUTOSAVE_DELAY_MS } from "@/modules/onboarding/constants/career-objectives"
import {
  draftFromObjectives,
  toCareerObjectivesInput,
  type CareerObjectivesDraftValues,
} from "@/modules/onboarding/hooks/career-objectives-draft"
import {
  careerObjectivesDraftFor,
  useCareerObjectivesDraftStore,
} from "@/modules/onboarding/hooks/use-career-objectives-draft-store"
import { confirmCareerObjectivesStage } from "@/modules/onboarding/server/actions"

export type CareerObjectivesFormError = Exclude<CareerObjectivesStageError, "invalid_input"> | "invalid_input" | "generic"

type UseCareerObjectivesOptions = {
  stage: CareerObjectivesStageOverview
  onConfirmed?: () => void
}

export function useCareerObjectives({ stage, onConfirmed }: UseCareerObjectivesOptions) {
  const router = useRouter()
  const defaultCurrency = stage.currencies.suggested[0] ?? ""
  const [isPending, startTransition] = useTransition()
  const current = stage.view.current
  const baseVersion = current?.version ?? null
  const draftKey = stage.draftKey
  const initial = () => draftFromObjectives(current?.objectives ?? null, defaultCurrency)
  const [values, setValues] = useState<CareerObjectivesDraftValues>(initial)
  const [issues, setIssues] = useState<CareerObjectivesIssues>({})
  const [formError, setFormError] = useState<CareerObjectivesFormError | null>(null)
  const [restoredAt, setRestoredAt] = useState<Date | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const dirty = useRef(false)
  const saveDraft = useCareerObjectivesDraftStore((state) => state.saveDraft)
  const clearDraft = useCareerObjectivesDraftStore((state) => state.clearDraft)

  useEffect(() => {
    let cancelled = false
    Promise.resolve(useCareerObjectivesDraftStore.persist.rehydrate()).then(() => {
      if (cancelled) return
      const stored = useCareerObjectivesDraftStore.getState().draft
      const draft = careerObjectivesDraftFor(stored, draftKey, baseVersion)
      if (stored !== null && draft === null) useCareerObjectivesDraftStore.getState().clearDraft()
      if (draft !== null) {
        setValues(draft.values)
        setRestoredAt(new Date(draft.savedAt))
      }
      setDraftReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [draftKey, baseVersion])

  useEffect(() => {
    if (!draftReady || !dirty.current) return
    const timer = setTimeout(() => {
      saveDraft({ ownerKey: draftKey, baseVersion, values, savedAt: Date.now() })
    }, CAREER_OBJECTIVES_AUTOSAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [draftReady, draftKey, baseVersion, values, saveDraft])

  const update = (change: (previous: CareerObjectivesDraftValues) => CareerObjectivesDraftValues) => {
    dirty.current = true
    setFormError(null)
    setValues(change)
  }

  const discardDraft = () => {
    dirty.current = false
    clearDraft()
    setRestoredAt(null)
    setIssues({})
    setFormError(null)
    setValues(initial())
  }

  const confirm = () => {
    setFormError(null)
    startTransition(async () => {
      try {
        const result = await confirmCareerObjectivesStage(toCareerObjectivesInput(values))
        if (result.ok) {
          dirty.current = false
          clearDraft()
          setIssues({})
          setRestoredAt(null)
          onConfirmed?.()
          router.refresh()
          return
        }
        if (result.error === "invalid_input") {
          setIssues(result.issues)
          setFormError("invalid_input")
          return
        }
        setIssues({})
        setFormError(result.error)
      } catch {
        setFormError("generic")
      }
    })
  }

  return { values, update, issues, formError, isPending, confirm, restoredAt, discardDraft, current }
}

export type CareerObjectivesController = ReturnType<typeof useCareerObjectives>
