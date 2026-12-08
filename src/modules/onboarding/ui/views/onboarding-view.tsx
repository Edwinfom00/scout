import { getOnboardingOverview } from "@/modules/onboarding/server/queries"
import { NextStagePending } from "@/modules/onboarding/ui/components/next-stage-pending"
import { OnboardingFrame } from "@/modules/onboarding/ui/components/onboarding-frame"
import { WelcomeStage } from "@/modules/onboarding/ui/components/welcome-stage"

export async function OnboardingView() {
  const overview = await getOnboardingOverview()

  return (
    <OnboardingFrame progress={overview.progress}>
      {overview.progress.currentStage === "account_and_notices" ? (
        <WelcomeStage
          firstName={overview.firstName}
          notice={overview.notice}
          noticeState={overview.noticeState}
        />
      ) : (
        <NextStagePending acknowledgement={overview.acknowledgement} />
      )}
    </OnboardingFrame>
  )
}
