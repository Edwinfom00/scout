import { requireCompletedOnboarding } from "@/modules/onboarding/server/queries"

type CompletedOnboardingGateProps = {
  children: React.ReactNode
}

export async function CompletedOnboardingGate({ children }: CompletedOnboardingGateProps) {
  await requireCompletedOnboarding()
  return children
}
