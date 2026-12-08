import { Suspense } from "react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import { OnboardingErrorState } from "@/modules/onboarding/ui/components/onboarding-error-state"
import { OnboardingFrame } from "@/modules/onboarding/ui/components/onboarding-frame"
import { OnboardingSkeleton } from "@/modules/onboarding/ui/components/onboarding-skeleton"
import { OnboardingView } from "@/modules/onboarding/ui/views/onboarding-view"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("onboarding")
  return { title: t("metadataTitle") }
}

export default function Page() {
  return (
    <ErrorBoundary
      fallback={
        <OnboardingFrame>
          <OnboardingErrorState />
        </OnboardingFrame>
      }
    >
      <Suspense
        fallback={
          <OnboardingFrame>
            <OnboardingSkeleton />
          </OnboardingFrame>
        }
      >
        <OnboardingView />
      </Suspense>
    </ErrorBoundary>
  )
}
