"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { AcknowledgeNoticeSection } from "@/modules/onboarding/ui/components/acknowledge-notice-section"
import { BaseNoticeDocument } from "@/modules/onboarding/ui/components/base-notice-document"
import { NoticeUnavailable } from "@/modules/onboarding/ui/components/notice-unavailable"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"
import { WelcomeExpectations } from "@/modules/onboarding/ui/components/welcome-expectations"

type WelcomeStageProps = Pick<OnboardingOverview, "firstName" | "notice" | "noticeState">

type WelcomeView = "intro" | "notice"

export function WelcomeStage({ firstName, notice, noticeState }: WelcomeStageProps) {
  const t = useTranslations("onboarding")
  const needsReacknowledgement = noticeState === "reacknowledgement_required"
  const [view, setView] = useState<WelcomeView>(needsReacknowledgement ? "notice" : "intro")
  const containerRef = useRef<HTMLDivElement>(null)
  const hasSwitched = useRef(false)
  const eyebrow = `${t("shell.stepNumber", { number: "01" })} · ${t("stages.account_and_notices")}`

  useEffect(() => {
    if (!hasSwitched.current) return
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [view])

  const showView = (next: WelcomeView) => {
    hasSwitched.current = true
    setView(next)
  }

  if (view === "intro") {
    return (
      <div ref={containerRef} className="flex flex-col gap-10">
        <StageHeader
          eyebrow={eyebrow}
          title={firstName ? t("welcome.title", { name: firstName }) : t("welcome.titleWithoutName")}
          description={t("welcome.description")}
        />
        <WelcomeExpectations />
        <Button type="button" className="h-10 w-full rounded-md" onClick={() => showView("notice")}>
          {t("welcome.start")}
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        {needsReacknowledgement ? null : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 self-start text-muted-foreground"
            onClick={() => showView("intro")}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            {t("notice.back")}
          </Button>
        )}
        <StageHeader
          eyebrow={eyebrow}
          title={needsReacknowledgement ? t("welcome.reacknowledgeTitle") : t("notice.title")}
          description={needsReacknowledgement ? t("welcome.reacknowledgeDescription") : t("notice.description")}
        />
      </div>
      {notice ? (
        <>
          <BaseNoticeDocument notice={notice} label={t("notice.heading")} />
          <AcknowledgeNoticeSection version={notice.version} contentHash={notice.contentHash} />
        </>
      ) : (
        <NoticeUnavailable
          title={t("notice.unavailableTitle")}
          description={t("notice.unavailableDescription")}
        />
      )}
    </div>
  )
}
