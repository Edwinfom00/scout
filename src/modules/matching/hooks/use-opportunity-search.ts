"use client"

import { useEffect, useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useRouter } from "@/i18n/navigation"
import type { MatchingError, SearchPlanPreview, SearchRunRecord } from "@/modules/matching/@types"
import { isRunActive, pollDelayOf, shouldPoll } from "@/modules/matching/hooks/search-run-status"
import {
  cancelOpportunitySearch,
  getOpportunitySearchStatus,
  previewOpportunitySearch,
  resumeOpportunitySearch,
  startOpportunitySearch,
} from "@/modules/matching/server/actions"
import { searchFormSchema, type SearchFormInput, type SearchFormValues } from "@/modules/matching/validators/search-form"

export type SearchActionError = MatchingError | "generic"

export function useOpportunitySearch({ latestRun }: { latestRun: SearchRunRecord | null }) {
  const router = useRouter()
  const [run, setRun] = useState(latestRun)
  const [pollFailures, setPollFailures] = useState(0)
  const [formError, setFormError] = useState<SearchActionError | null>(null)
  const [runError, setRunError] = useState<SearchActionError | null>(null)
  const [preview, setPreview] = useState<SearchPlanPreview | null>(null)
  const [previewError, setPreviewError] = useState<SearchActionError | null>(null)
  const [isPending, startSubmitting] = useTransition()
  const [isPreviewing, startPreviewing] = useTransition()
  const [isChanging, startChanging] = useTransition()

  const form = useForm<SearchFormInput, unknown, SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues: { terms: "" },
    mode: "onTouched",
  })

  const runId = run?.id ?? null
  const polling = shouldPoll(run, pollFailures)

  useEffect(() => {
    if (!polling || runId === null) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const result = await getOpportunitySearchStatus({ runId })
        if (cancelled) return
        if (!result.ok) {
          setPollFailures((count) => count + 1)
          return
        }
        setPollFailures(0)
        setRun(result.value)
        if (!isRunActive(result.value)) router.refresh()
      } catch {
        if (!cancelled) setPollFailures((count) => count + 1)
      }
    }, pollDelayOf(run))
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [polling, runId, run, router])

  const adopt = (next: SearchRunRecord) => {
    setPollFailures(0)
    setRun(next)
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    setRunError(null)
    startSubmitting(async () => {
      try {
        const result = await startOpportunitySearch({ terms: values.terms })
        if (!result.ok) {
          setFormError(result.error)
          return
        }
        adopt(result.value)
        form.reset({ terms: "" })
      } catch {
        setFormError("generic")
      }
    })
  })

  const loadPreview = () => {
    setPreviewError(null)
    startPreviewing(async () => {
      try {
        const result = await previewOpportunitySearch()
        if (!result.ok) {
          setPreviewError(result.error)
          return
        }
        setPreview(result.value)
      } catch {
        setPreviewError("generic")
      }
    })
  }

  const change = (action: typeof cancelOpportunitySearch) => {
    if (runId === null) return
    setRunError(null)
    startChanging(async () => {
      try {
        const result = await action({ runId })
        if (!result.ok) {
          setRunError(result.error)
          return
        }
        adopt(result.value)
        if (!isRunActive(result.value)) router.refresh()
      } catch {
        setRunError("generic")
      }
    })
  }

  return {
    form,
    onSubmit,
    isPending,
    formError,
    run,
    runError,
    isChanging,
    pollingStopped: isRunActive(run) && !polling,
    cancel: () => change(cancelOpportunitySearch),
    resume: () => change(resumeOpportunitySearch),
    preview,
    previewError,
    isPreviewing,
    loadPreview,
    closePreview: () => setPreview(null),
  }
}
