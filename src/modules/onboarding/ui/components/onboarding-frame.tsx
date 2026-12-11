import type { OnboardingProgress } from "@/modules/onboarding/@types"
import { OnboardingProgressBar } from "@/modules/onboarding/ui/components/onboarding-progress-bar"
import { OnboardingRail } from "@/modules/onboarding/ui/components/onboarding-rail"

type OnboardingFrameProps = {
  progress?: OnboardingProgress
  children: React.ReactNode
}

export function OnboardingFrame({ progress, children }: OnboardingFrameProps) {
  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="hidden border-r bg-muted/25 lg:block">
        <div className="sticky top-14 max-h-[calc(100svh-3.5rem)] overflow-y-auto px-7 py-10">
          {progress ? <OnboardingRail progress={progress} /> : null}
        </div>
      </aside>
      <main className="flex min-w-0 flex-col px-5 py-8 sm:px-10 lg:py-16 xl:has-data-immersive-stage:p-0">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-10 xl:has-data-wide-stage:max-w-5xl xl:has-data-immersive-stage:max-w-none">
          {progress ? (
            <div className="lg:hidden">
              <OnboardingProgressBar progress={progress} />
            </div>
          ) : null}
          {children}
        </div>
      </main>
    </div>
  )
}
