import { getLocale } from "next-intl/server"
import { redirect } from "@/i18n/navigation"
import { ONBOARDING_ROUTES } from "@/modules/onboarding/constants/routes"
import { getOnboardingOverview } from "@/modules/onboarding/server/queries"
import { OnboardingFrame } from "@/modules/onboarding/ui/components/onboarding-frame"
import { PolicyReviewStage } from "@/modules/onboarding/ui/components/policy-review-stage"

export async function PolicyReviewView() {
  const overview = await getOnboardingOverview()
  if (overview.autonomy.view.policy.latest === null) {
    return redirect({ href: ONBOARDING_ROUTES.onboarding, locale: await getLocale() })
  }

  return (
    <OnboardingFrame progress={overview.progress}>
      <PolicyReviewStage autonomy={overview.autonomy} persona={overview.persona} />
    </OnboardingFrame>
  )
}
