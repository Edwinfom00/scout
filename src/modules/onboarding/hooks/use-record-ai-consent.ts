"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useRouter } from "@/i18n/navigation"
import type { BaseNoticeDocument, OnboardingError } from "@/modules/onboarding/@types"
import { recordAiConsentDecision } from "@/modules/onboarding/server/actions"
import { aiConsentDecisionSchema } from "@/modules/onboarding/validators/ai-consent-decision"

type FormError = OnboardingError | "generic"

type UseRecordAiConsentOptions = Pick<BaseNoticeDocument, "version" | "contentHash"> & {
  onRecorded?: () => void
}

export function useRecordAiConsent({ version, contentHash, onRecorded }: UseRecordAiConsentOptions) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<FormError | null>(null)

  const form = useForm({
    resolver: zodResolver(aiConsentDecisionSchema),
    defaultValues: { version, contentHash },
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      try {
        const result = await recordAiConsentDecision(values)
        if (!result.ok) {
          setFormError(result.error)
          return
        }
        onRecorded?.()
        router.refresh()
      } catch {
        setFormError("generic")
      }
    })
  })

  return { form, onSubmit, isPending, formError }
}
