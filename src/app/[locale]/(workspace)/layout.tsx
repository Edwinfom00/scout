import { Suspense } from "react"
import { WorkspaceShell } from "@/components/workspace/workspace-shell"
import { SignedInUserButton } from "@/modules/identity/ui/components/signed-in-user-button"
import { UserButtonSkeleton } from "@/modules/identity/ui/components/user-button"
import { CompletedOnboardingGate } from "@/modules/onboarding/ui/components/completed-onboarding-gate"
import { AgentDockSlot } from "@/modules/workspace/ui/components/agent-dock-slot"

export default function WorkspaceLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <WorkspaceShell
      userButton={
        <Suspense fallback={<UserButtonSkeleton />}>
          <SignedInUserButton />
        </Suspense>
      }
    >
      <Suspense>
        <CompletedOnboardingGate>{children}</CompletedOnboardingGate>
      </Suspense>
      <Suspense>
        <AgentDockSlot />
      </Suspense>
    </WorkspaceShell>
  )
}
