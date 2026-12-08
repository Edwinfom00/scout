"use client"

import { useEffect, useRef } from "react"
import { ArrowLeftIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { AiConsentOverview } from "@/modules/onboarding/@types"
import { AiConsentDecisionSection } from "@/modules/onboarding/ui/components/ai-consent-decision-section"
import { BaseNoticeDocument } from "@/modules/onboarding/ui/components/base-notice-document"
import { NoticeUnavailable } from "@/modules/onboarding/ui/components/notice-unavailable"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type AiConsentStageProps = Pick<AiConsentOverview, "notice" | "state"> & {
  onCancel?: () => void
  onRecorded?: () => void
}

export function AiConsentStage({ notice, state, onCancel, onRecorded }: AiConsentStageProps) {
  const t = useTranslations("onboarding")
  const containerRef = useRef<HTMLDivElement>(null)
  const needsRedecision = state === "redecision_required"
  const eyebrow = `${t("shell.stepNumber", { number: "02" })} · ${t("stages.ai_consent")}`

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  return (
    <div ref={containerRef} className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 self-start text-muted-foreground"
            onClick={onCancel}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            {t("aiConsent.cancel")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={eyebrow}
          title={needsRedecision ? t("aiConsent.redecideTitle") : t("aiConsent.title")}
          description={needsRedecision ? t("aiConsent.redecideDescription") : t("aiConsent.description")}
        />
      </div>
      {notice ? (
        <>
          <BaseNoticeDocument notice={notice} label={t("aiConsent.noticeLabel")} />
          <AiConsentDecisionSection
            version={notice.version}
            contentHash={notice.contentHash}
            onRecorded={onRecorded}
          />
        </>
      ) : (
        <NoticeUnavailable
          title={t("aiConsent.unavailableTitle")}
          description={t("aiConsent.unavailableDescription")}
        />
      )}
    </div>
  )
}
