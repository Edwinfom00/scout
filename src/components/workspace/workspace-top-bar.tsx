import { useTranslations } from "next-intl"
import { ScoutLogo } from "@/components/brand"
import { Separator } from "@/components/ui/separator"
import { WorkspaceNavItems } from "@/components/workspace/workspace-nav-link"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"

type WorkspaceTopBarProps = {
  userButton: React.ReactNode
}

export function WorkspaceTopBar({ userButton }: WorkspaceTopBarProps) {
  const t = useTranslations("workspace.nav")

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link
          href={WORKSPACE_ROUTES.overview}
          className="mr-auto rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ScoutLogo className="gap-3 text-2xl" markClassName="size-10" />
        </Link>
        <nav aria-label={t("label")} className="hidden h-full md:block">
          <ul className="flex h-full items-stretch">
            <WorkspaceNavItems placement="bar" />
          </ul>
        </nav>
        <Separator orientation="vertical" className="hidden h-8 md:block" />
        <div className="flex h-full items-center">{userButton}</div>
      </div>
    </header>
  )
}
