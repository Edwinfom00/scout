"use client"

import { useState, useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import type { AgreementStageError, BaseNoticeDocument } from "@/modules/onboarding/@types"
import { acceptDelegationAgreement } from "@/modules/onboarding/server/actions"

type AcceptAgreementFailure = AgreementStageError | "generic"

export function useAcceptAgreement(document: Pick<BaseNoticeDocument, "version" | "contentHash" | "requiredAcknowledgements">) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [acknowledged, setAcknowledged] = useState<ReadonlySet<string>>(new Set())
  const [affirmed, setAffirmed] = useState(false)
  const [failure, setFailure] = useState<AcceptAgreementFailure | null>(null)
  const complete = affirmed && document.requiredAcknowledgements.every((id) => acknowledged.has(id))

  const toggle = (id: string, checked: boolean) =>
    setAcknowledged((previous) => {
      const next = new Set(previous)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  const accept = () => {
    if (!complete) return
    setFailure(null)
    startTransition(async () => {
      try {
        const result = await acceptDelegationAgreement({
          version: document.version,
          contentHash: document.contentHash,
          acknowledgedSectionIds: [...acknowledged],
          affirmed: true,
        })
        if (!result.ok) {
          setFailure(result.error)
          return
        }
        router.refresh()
      } catch {
        setFailure("generic")
      }
    })
  }

  return { acknowledged, toggle, affirmed, setAffirmed, complete, accept, isPending, failure }
}

export type AcceptAgreementController = ReturnType<typeof useAcceptAgreement>
