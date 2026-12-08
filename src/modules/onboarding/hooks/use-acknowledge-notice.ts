"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useRouter } from "@/i18n/navigation"
import type { BaseNoticeDocument, OnboardingError } from "@/modules/onboarding/@types"
import { acknowledgeBaseNotice } from "@/modules/onboarding/server/actions"
import { acknowledgeNoticeSchema } from "@/modules/onboarding/validators/acknowledge-notice"

type FormError = OnboardingError | "generic"

export function useAcknowledgeNotice(notice: Pick<BaseNoticeDocument, "version" | "contentHash">) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<FormError | null>(null)

  const form = useForm({
    resolver: zodResolver(acknowledgeNoticeSchema),
    defaultValues: { version: notice.version, contentHash: notice.contentHash, affirmed: false },
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      try {
        const result = await acknowledgeBaseNotice(values)
        if (!result.ok) {
          setFormError(result.error)
          return
        }
        router.refresh()
      } catch {
        setFormError("generic")
      }
    })
  })

  return { form, onSubmit, isPending, formError }
}
