"use client"

import { useEffect } from "react"
import { RotateCwIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useErrorBoundary } from "@/components/shared/error-boundary"
import { Button } from "@/components/ui/button"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

export function OnboardingErrorState() {
  const boundary = useErrorBoundary()
  const t = useTranslations("onboarding")

  useEffect(() => {
    if (boundary?.error) console.error("[onboarding:view]", boundary.error)
  }, [boundary?.error])

  return (
    <div className="flex flex-col gap-8">
      <StageHeader
        eyebrow={t("shell.railLabel")}
        title={t("state.errorTitle")}
        description={t("state.errorDescription")}
      />
      {boundary ? (
        <Button type="button" className="h-10 w-full rounded-md" onClick={() => boundary.retry()}>
          <RotateCwIcon data-icon="inline-start" />
          {t("state.retry")}
        </Button>
      ) : null}
    </div>
  )
}
