import { OnboardingLayoutView } from "@/modules/onboarding/ui/views/onboarding-layout-view"

export default function OnboardingLayout({ children }: LayoutProps<"/[locale]">) {
  return <OnboardingLayoutView>{children}</OnboardingLayoutView>
}
