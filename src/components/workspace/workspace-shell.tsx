import { WorkspaceTabBar } from "@/components/workspace/workspace-tab-bar"
import { WorkspaceTopBar } from "@/components/workspace/workspace-top-bar"

type WorkspaceShellProps = {
  userButton: React.ReactNode
  children: React.ReactNode
}

export function WorkspaceShell({ userButton, children }: WorkspaceShellProps) {
  return (
    <div className="flex min-h-svh flex-1 flex-col bg-background">
      <WorkspaceTopBar userButton={userButton} />
      <div className="flex flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</div>
      <WorkspaceTabBar />
    </div>
  )
}
