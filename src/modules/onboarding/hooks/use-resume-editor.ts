"use client"

import { useMemo, useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, type FieldPath } from "react-hook-form"
import type { ResumeContent, ResumeVersionView } from "@/modules/resume/@types"
import {
  resumeEditCatalogOf,
  resumeEditFormValuesOf,
  resumeEditInputOf,
  resumeEditIssuesOf,
} from "@/modules/onboarding/hooks/resume-edit-values"
import type { MasterResume, ResumeActionError } from "@/modules/onboarding/hooks/use-master-resume"
import { resumeEditFormSchema, type ResumeEditFormValues } from "@/modules/onboarding/validators/resume-edit-form"

type UseResumeEditorOptions = {
  applyEdit: MasterResume["applyEdit"]
  factContent: ResumeContent | null
}

export function useResumeEditor({ applyEdit, factContent }: UseResumeEditorOptions) {
  const [base, setBase] = useState<ResumeVersionView | null>(null)
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<ResumeActionError | null>(null)

  const form = useForm<ResumeEditFormValues>({
    resolver: zodResolver(resumeEditFormSchema),
    mode: "onTouched",
  })

  const catalog = useMemo(() => (base === null ? null : resumeEditCatalogOf(base.content, factContent)), [base, factContent])

  const open = (version: ResumeVersionView) => {
    setFormError(null)
    form.reset(resumeEditFormValuesOf(version.content, factContent))
    setBase(version)
  }

  const close = () => {
    if (isPending) return
    setBase(null)
  }

  const onSubmit = form.handleSubmit((values) => {
    if (base === null) return
    setFormError(null)
    startTransition(async () => {
      const outcome = await applyEdit(resumeEditInputOf(base, values))
      if (outcome.ok) {
        setBase(null)
        return
      }
      const issues = outcome.issues ? resumeEditIssuesOf(outcome.issues, values) : []
      for (const issue of issues) {
        form.setError(issue.path as FieldPath<ResumeEditFormValues>, { type: "server", message: issue.reason })
      }
      setFormError(issues.length > 0 ? "unsupported_claims" : outcome.error)
    })
  })

  return {
    form,
    base,
    catalog,
    isOpen: base !== null,
    isPending,
    formError,
    hasHeadline: base !== null && (base.content.headline !== null || factContent?.headline != null),
    hasSummary: base !== null && (base.content.summary !== null || factContent?.summary != null),
    open,
    close,
    onSubmit,
  }
}

export type ResumeEditor = ReturnType<typeof useResumeEditor>
