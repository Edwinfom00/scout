import { useTranslations } from "next-intl"
import { WorkspaceNavItems } from "@/components/workspace/workspace-nav-link"

export function WorkspaceTabBar() {
  const t = useTranslations("workspace.nav")

  return (
    <nav
      aria-label={t("label")}
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="flex h-14 items-stretch">
        <WorkspaceNavItems placement="tabs" />
      </ul>
    </nav>
  )
}
