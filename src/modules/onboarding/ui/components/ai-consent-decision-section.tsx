"use client"

import type { BaseNoticeDocument } from "@/modules/onboarding/@types"
import { useRecordAiConsent } from "@/modules/onboarding/hooks/use-record-ai-consent"
import { AiConsentDecisionForm } from "@/modules/onboarding/ui/components/ai-consent-decision-form"

type AiConsentDecisionSectionProps = Pick<BaseNoticeDocument, "version" | "contentHash"> & {
  onRecorded?: () => void
}

export function AiConsentDecisionSection(props: AiConsentDecisionSectionProps) {
  const record = useRecordAiConsent(props)
  return <AiConsentDecisionForm {...record} />
}
