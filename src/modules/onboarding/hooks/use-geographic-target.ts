"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import type { GeographyIssues } from "@/modules/geography/@types"
import type { GeographyStageError, GeographyStageOverview } from "@/modules/onboarding/@types"
import {
  draftFromTarget,
  toGeographyInput,
  type GeographyDraftValues,
} from "@/modules/onboarding/hooks/geography-draft"
import { geographyDraftFor, useGeographyDraftStore } from "@/modules/onboarding/hooks/use-geography-draft-store"
import { confirmGeographyStage } from "@/modules/onboarding/server/actions"

const AUTOSAVE_DELAY_MS = 400

export type GeographyFormError = Exclude<GeographyStageError, "invalid_input"> | "invalid_input" | "generic"

type UseGeographicTargetOptions = {
  stage: GeographyStageOverview
  onConfirmed?: () => void
}

export function useGeographicTarget({ stage, onConfirmed }: UseGeographicTargetOptions) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const current = stage.view.current
  const baseVersion = current?.version ?? null
  const draftKey = stage.draftKey
  const [values, setValues] = useState<GeographyDraftValues>(() => draftFromTarget(current?.target ?? null))
  const [issues, setIssues] = useState<GeographyIssues>({})
  const [formError, setFormError] = useState<GeographyFormError | null>(null)
  const [restoredAt, setRestoredAt] = useState<Date | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const dirty = useRef(false)
  const saveDraft = useGeographyDraftStore((state) => state.saveDraft)
  const clearDraft = useGeographyDraftStore((state) => state.clearDraft)

  useEffect(() => {
    let cancelled = false
    Promise.resolve(useGeographyDraftStore.persist.rehydrate()).then(() => {
      if (cancelled) return
      const stored = useGeographyDraftStore.getState().draft
      const draft = geographyDraftFor(stored, draftKey, baseVersion)
      if (stored !== null && draft === null) useGeographyDraftStore.getState().clearDraft()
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
    }, AUTOSAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [draftReady, draftKey, baseVersion, values, saveDraft])

  const update = (change: (previous: GeographyDraftValues) => GeographyDraftValues) => {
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
    setValues(draftFromTarget(current?.target ?? null))
  }

  const confirm = () => {
    setFormError(null)
    startTransition(async () => {
      try {
        const result = await confirmGeographyStage(toGeographyInput(values))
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

export type GeographicTargetController = ReturnType<typeof useGeographicTarget>
