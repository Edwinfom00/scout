"use client"

import { useEffect, useState, useTransition } from "react"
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

export type SearchActionError = MatchingError | "generic"

export function useOpportunitySearch({ latestRun }: { latestRun: SearchRunRecord | null }) {
  const router = useRouter()
  const [run, setRun] = useState(latestRun)
  const [finishedRunId, setFinishedRunId] = useState<string | null>(null)
  const [pollFailures, setPollFailures] = useState(0)
  const [startError, setStartError] = useState<SearchActionError | null>(null)
  const [runError, setRunError] = useState<SearchActionError | null>(null)
  const [preview, setPreview] = useState<SearchPlanPreview | null>(null)
  const [previewError, setPreviewError] = useState<SearchActionError | null>(null)
  const [isStarting, startStarting] = useTransition()
  const [isPreviewing, startPreviewing] = useTransition()
  const [isChanging, startChanging] = useTransition()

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
        if (!isRunActive(result.value)) {
          setFinishedRunId(result.value.id)
          router.refresh()
        }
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
    setFinishedRunId(null)
    setRun(next)
  }

  const start = () => {
    setStartError(null)
    setRunError(null)
    startStarting(async () => {
      try {
        const result = await startOpportunitySearch({})
        if (!result.ok) {
          setStartError(result.error)
          return
        }
        adopt(result.value)
      } catch {
        setStartError("generic")
      }
    })
  }

  const follow = async (nextRunId: string) => {
    if (nextRunId === runId) return
    try {
      const result = await getOpportunitySearchStatus({ runId: nextRunId })
      if (result.ok) adopt(result.value)
    } catch {
      setRunError("generic")
    }
  }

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
    run,
    start,
    follow,
    isStarting,
    startError,
    runError,
    isChanging,
    pollingStopped: isRunActive(run) && !polling,
    justFinished: run !== null && run.id === finishedRunId,
    dismissFinished: () => setFinishedRunId(null),
    cancel: () => change(cancelOpportunitySearch),
    resume: () => change(resumeOpportunitySearch),
    preview,
    previewError,
    isPreviewing,
    loadPreview,
    closePreview: () => setPreview(null),
  }
}

export type OpportunitySearch = ReturnType<typeof useOpportunitySearch>
