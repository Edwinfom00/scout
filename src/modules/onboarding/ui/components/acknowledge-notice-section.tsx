"use client"

import type { BaseNoticeDocument } from "@/modules/onboarding/@types"
import { useAcknowledgeNotice } from "@/modules/onboarding/hooks/use-acknowledge-notice"
import { AcknowledgeNoticeForm } from "@/modules/onboarding/ui/components/acknowledge-notice-form"

type AcknowledgeNoticeSectionProps = {
  version: BaseNoticeDocument["version"]
  contentHash: BaseNoticeDocument["contentHash"]
}

export function AcknowledgeNoticeSection({ version, contentHash }: AcknowledgeNoticeSectionProps) {
  const acknowledge = useAcknowledgeNotice({ version, contentHash })
  return <AcknowledgeNoticeForm {...acknowledge} />
}
