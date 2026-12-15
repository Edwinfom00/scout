"use client"

import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import type { OpportunityDetail } from "@/modules/matching/@types"
import { interestedFrom } from "@/modules/matching/hooks/feedback-state"
import { useOpportunityFeedback } from "@/modules/matching/hooks/use-opportunity-feedback"
import {
  OpportunityActionBar,
  OpportunityFeedbackStatus,
  OpportunityHeaderActions,
} from "@/modules/matching/ui/components/opportunity-actions"

export function OpportunityDetailActions({ detail }: { detail: OpportunityDetail }) {
  const t = useTranslations("matching.actions")
  const router = useRouter()
  const feedback = useOpportunityFeedback({
    opportunityId: detail.opportunityId,
    state: detail.state,
    interested: interestedFrom(detail.feedback),
    onChange: () => router.refresh(),
  })
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t("moreHint")}</p>
        <OpportunityHeaderActions feedback={feedback} title={detail.title} />
      </div>
      <OpportunityFeedbackStatus feedback={feedback} />
      <OpportunityActionBar feedback={feedback} title={detail.title} />
    </div>
  )
}
