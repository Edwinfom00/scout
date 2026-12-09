"use client"

import { useCallback, useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { ResumeStageError, ResumeStageOverview } from "@/modules/onboarding/@types"
import { RESUME_POLL_INTERVAL_MS } from "@/modules/onboarding/constants/messages"
import { resumeTemplateEditOf } from "@/modules/onboarding/hooks/resume-edit-values"
import {
  approveMasterResumeVersion,
  editMasterResumeVersion,
  generateMasterResume,
  getMasterResume,
  getMasterResumeDownloadLink,
  getMasterResumeVersionDetail,
  retryMasterResumeRendering,
} from "@/modules/onboarding/server/actions"
import type {
  MasterResumeOverview,
  ResumeGenerationRequest,
  ResumeIssues,
  ResumeTemplateKey,
  ResumeVersionView,
} from "@/modules/resume/@types"
import {
  RESUME_GENERATION_ACTIVE_STATUSES,
  RESUME_RENDER_ACTIVE_STATUSES,
} from "@/modules/resume/constants/resume"
import type { ResumeEditInput } from "@/modules/resume/validators/resume"

export type ResumeActionError = ResumeStageError | "generic"

export type ResumeEditOutcome =
  | { ok: true }
  | { ok: false; error: ResumeActionError; issues?: ResumeIssues }

function isGenerating(overview: MasterResumeOverview) {
  const status = overview.generation?.status
  return status !== undefined && (RESUME_GENERATION_ACTIVE_STATUSES as readonly string[]).includes(status)
}

function isRendering(version: ResumeVersionView | null) {
  const status = version?.render?.status
  return status !== undefined && (RESUME_RENDER_ACTIVE_STATUSES as readonly string[]).includes(status)
}

export function canApprove(version: ResumeVersionView | null) {
  return (
    version !== null &&
    version.profileCurrent &&
    version.render?.status === "ready" &&
    version.render.fileHash !== null
  )
}

export function useMasterResume({ master, defaultLanguage }: Pick<ResumeStageOverview, "master" | "defaultLanguage">) {
  const router = useRouter()
  const [overview, setOverview] = useState(master)
  const [source, setSource] = useState(master)
  if (source !== master) {
    setSource(master)
    setOverview(master)
  }
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<ResumeVersionView | null>(null)
  const [error, setError] = useState<ResumeActionError | null>(null)
  const [confirmedId, setConfirmedId] = useState<string | null>(null)
  const [isGeneratingRequest, startGenerating] = useTransition()
  const [isSwitchingTemplate, startSwitchingTemplate] = useTransition()
  const [isApproving, startApproving] = useTransition()
  const [isDownloading, startDownloading] = useTransition()
  const [isRetrying, startRetrying] = useTransition()

  const latest = overview.latest
  const viewingLatest = selectedId === null || selectedId === latest?.id
  const selected = viewingLatest ? latest : detail?.id === selectedId ? detail : null
  const generating = isGenerating(overview)
  const active = generating || isRendering(latest) || isRendering(selected)

  const refresh = useCallback(async () => {
    const result = await getMasterResume()
    if (!result.ok) {
      setError(result.error)
      return null
    }
    setOverview(result.value)
    return result.value
  }, [])

  const loadDetail = useCallback(async (resumeVersionId: string) => {
    const result = await getMasterResumeVersionDetail({ resumeVersionId })
    if (result.ok) setDetail(result.value)
    else setError(result.error)
  }, [])

  useEffect(() => {
    if (!active) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const next = await refresh()
        if (cancelled || next === null) return
        if (!viewingLatest && selectedId !== null) await loadDetail(selectedId)
        if (isGenerating(overview) && !isGenerating(next) && next.generation?.resumeVersionId) {
          setSelectedId(next.generation.resumeVersionId === next.latest?.id ? null : next.generation.resumeVersionId)
        }
      } catch {
        if (!cancelled) setOverview((current) => ({ ...current }))
      }
    }, RESUME_POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [active, overview, refresh, loadDetail, selectedId, viewingLatest])

  const select = (resumeVersionId: string) => {
    setError(null)
    if (resumeVersionId === latest?.id) {
      setSelectedId(null)
      return
    }
    setSelectedId(resumeVersionId)
    if (detail?.id !== resumeVersionId) {
      loadDetail(resumeVersionId).catch(() => setError("generic"))
    }
  }

  const show = (version: ResumeVersionView, next: MasterResumeOverview | null) => {
    const isLatest = (next ?? overview).latest?.id === version.id
    setDetail(isLatest ? null : version)
    setSelectedId(isLatest ? null : version.id)
  }

  const generate = (request: ResumeGenerationRequest) => {
    setError(null)
    startGenerating(async () => {
      try {
        const result = await generateMasterResume(request)
        if (!result.ok) {
          setError(result.error)
          return
        }
        const next = await refresh()
        if (result.value.kind === "reused") show(result.value.version, next)
        else setSelectedId(null)
      } catch {
        setError("generic")
      }
    })
  }

  const applyEdit = async (input: ResumeEditInput): Promise<ResumeEditOutcome> => {
    setError(null)
    try {
      const result = await editMasterResumeVersion(input)
      if (!result.ok) {
        return "issues" in result ? { ok: false, error: result.error, issues: result.issues } : { ok: false, error: result.error }
      }
      const next = await refresh()
      show(result.value, next)
      return { ok: true }
    } catch {
      return { ok: false, error: "generic" }
    }
  }

  const changeTemplate = (templateKey: ResumeTemplateKey) => {
    if (selected === null || selected.template.key === templateKey) return
    startSwitchingTemplate(async () => {
      const outcome = await applyEdit(resumeTemplateEditOf(selected, templateKey))
      if (!outcome.ok) setError(outcome.error)
    })
  }

  const retryRender = () => {
    if (selected === null) return
    setError(null)
    startRetrying(async () => {
      try {
        const result = await retryMasterResumeRendering({ resumeVersionId: selected.id })
        if (!result.ok) {
          setError(result.error)
          return
        }
        const next = await refresh()
        show(result.value, next)
      } catch {
        setError("generic")
      }
    })
  }

  const download = () => {
    if (selected === null) return
    setError(null)
    startDownloading(async () => {
      try {
        const result = await getMasterResumeDownloadLink({ resumeVersionId: selected.id })
        if (!result.ok) {
          setError(result.error)
          return
        }
        window.location.assign(result.value.url)
      } catch {
        setError("generic")
      }
    })
  }

  const approve = (onApproved?: () => void) => {
    const fileHash = selected?.render?.fileHash
    if (selected === null || !canApprove(selected) || typeof fileHash !== "string" || confirmedId !== selected.id) return
    const approval = { resumeVersionId: selected.id, contentHash: selected.contentHash, fileHash }
    setError(null)
    startApproving(async () => {
      try {
        const result = await approveMasterResumeVersion(approval)
        if (!result.ok) {
          setError(result.error)
          await refresh()
          return
        }
        onApproved?.()
        router.refresh()
      } catch {
        setError("generic")
      }
    })
  }

  return {
    overview,
    latest,
    selected,
    isLoadingSelection: selectedId !== null && selected === null,
    viewingLatest,
    generating,
    defaultLanguage,
    error,
    clearError: () => setError(null),
    reviewConfirmed: selected !== null && confirmedId === selected.id,
    confirmReview: (checked: boolean) => setConfirmedId(checked && selected !== null ? selected.id : null),
    select,
    generate,
    applyEdit,
    changeTemplate,
    retryRender,
    download,
    approve,
    isGeneratingRequest,
    isSwitchingTemplate,
    isApproving,
    isDownloading,
    isRetrying,
  }
}

export type MasterResume = ReturnType<typeof useMasterResume>
