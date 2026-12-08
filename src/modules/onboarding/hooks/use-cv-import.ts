"use client"

import { useCallback, useEffect, useMemo, useState, useTransition } from "react"
import type { CvImportStageError } from "@/modules/onboarding/@types"
import { CV_IMPORT_POLL_INTERVAL_MS } from "@/modules/onboarding/constants/messages"
import {
  buildCvReview,
  defaultCvSelection,
  isSelectable,
  type CvReviewItem,
  type CvReviewSection,
} from "@/modules/onboarding/hooks/cv-import-merge"
import { withAllSections } from "@/modules/onboarding/hooks/profile-entry-values"
import { dismissCvImport, getCvImport, startCvImport } from "@/modules/onboarding/server/actions"
import type { CvImportProposal, CvImportView } from "@/modules/professional-profile/@types"
import { CV_IMPORT_ACTIVE_STATUSES, CV_IMPORT_LIMITS } from "@/modules/professional-profile/constants/profile"
import type { ProfessionalProfileInput } from "@/modules/professional-profile/validators/profile"

export type CvImportError = CvImportStageError | "generic"

type Selection = { jobId: string; keys: ReadonlySet<string> }

type UseCvImportOptions = {
  getValues: () => ProfessionalProfileInput
  applyImport: (proposal: CvImportProposal, items: readonly CvReviewItem[], selected: ReadonlySet<string>) => number
}

function isActive(job: CvImportView | null) {
  return job !== null && (CV_IMPORT_ACTIVE_STATUSES as readonly string[]).includes(job.status)
}

function looksLikePdf(file: File) {
  return file.type === "application/pdf" || /\.pdf$/iu.test(file.name)
}

export function useCvImport({ getValues, applyImport }: UseCvImportOptions) {
  const [job, setJob] = useState<CvImportView | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState<CvImportError | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [applied, setApplied] = useState<{ count: number; fileName: string } | null>(null)
  const [isUploading, startUpload] = useTransition()
  const [isClosing, startClosing] = useTransition()
  const active = isActive(job)

  useEffect(() => {
    let cancelled = false
    getCvImport()
      .then((result) => {
        if (cancelled) return
        if (result.ok) setJob(result.job)
        setIsLoaded(true)
      })
      .catch(() => {
        if (!cancelled) setIsLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!active) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const result = await getCvImport()
        if (cancelled) return
        if (result.ok) setJob(result.job)
        else setError(result.error === "unauthenticated" ? "unauthenticated" : "store_unavailable")
      } catch {
        if (!cancelled) setJob((current) => (current ? { ...current } : current))
      }
    }, CV_IMPORT_POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [active, job])

  const proposal = job?.status === "ready" ? job.proposal : null

  const items = useMemo(
    () => (proposal === null ? [] : buildCvReview(proposal, withAllSections(getValues()))),
    [proposal, getValues],
  )

  const selected = useMemo(
    () => (job !== null && selection?.jobId === job.id ? selection.keys : defaultCvSelection(items)),
    [job, selection, items],
  )

  const select = useCallback(
    (keys: readonly string[], on: boolean) => {
      if (job === null) return
      const next = new Set(selected)
      for (const key of keys) {
        if (on) next.add(key)
        else next.delete(key)
      }
      setSelection({ jobId: job.id, keys: next })
    },
    [job, selected],
  )

  const toggle = (item: CvReviewItem) => {
    if (isSelectable(item)) select([item.key], !selected.has(item.key))
  }

  const setSection = (section: CvReviewSection, on: boolean) =>
    select(
      items.filter((item) => item.section === section && isSelectable(item)).map((item) => item.key),
      on,
    )

  const upload = (file: File) => {
    setApplied(null)
    if (!looksLikePdf(file)) {
      setError("not_a_pdf")
      return
    }
    if (file.size > CV_IMPORT_LIMITS.maxBytes) {
      setError("file_too_large")
      return
    }
    setError(null)
    const data = new FormData()
    data.set("file", file)
    startUpload(async () => {
      try {
        const result = await startCvImport(data)
        if (result.ok) {
          setSelection(null)
          setJob(result.job)
        } else {
          setError(result.error)
        }
      } catch {
        setError("generic")
      }
    })
  }

  const close = () => {
    startClosing(async () => {
      try {
        const result = await dismissCvImport()
        if (!result.ok) {
          setError(result.error === "unauthenticated" ? "unauthenticated" : "store_unavailable")
          return
        }
        setJob(null)
        setSelection(null)
      } catch {
        setError("generic")
      }
    })
  }

  const apply = () => {
    if (job === null || proposal === null) return
    const count = applyImport(proposal, items, selected)
    setApplied({ count, fileName: job.fileName })
    close()
  }

  const discard = () => {
    setApplied(null)
    setError(null)
    close()
  }

  const selectedCount = items.filter((item) => selected.has(item.key) && isSelectable(item)).length

  return {
    job,
    isLoaded,
    isActive: active,
    isUploading,
    isClosing,
    error,
    clearError: () => setError(null),
    upload,
    items,
    selected,
    selectedCount,
    toggle,
    setSection,
    apply,
    discard,
    applied,
    dismissApplied: () => setApplied(null),
  }
}

export type CvImport = ReturnType<typeof useCvImport>
