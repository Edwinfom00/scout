import { ScoutLogo } from "@/components/brand"
import { LocaleSwitcher } from "@/components/shared/locale-switcher"
import { ThemeSwitcher } from "@/components/shared/theme-switcher"
import { Link } from "@/i18n/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { AuthFieldPanel } from "@/modules/identity/ui/components/auth-field-panel"

type AuthLayoutViewProps = {
  children: React.ReactNode
}

export function AuthLayoutView({ children }: AuthLayoutViewProps) {
  return (
    <div className="grid min-h-svh flex-1 grid-cols-1 bg-background lg:h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:overflow-hidden">
      <main className="flex min-w-0 flex-col items-center px-5 py-8 sm:px-12 sm:py-10 lg:h-svh lg:overflow-y-auto lg:px-16 xl:px-24 scrollbar-none [&::-webkit-scrollbar]:hidden">
        <header className="flex w-full max-w-md items-center justify-between gap-4">
          <Link
            href={AUTH_ROUTES.signIn}
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ScoutLogo className="text-2xl" />
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitcher />
            <ThemeSwitcher />
          </div>
        </header>
        <div className="flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</div>
      </main>
      <AuthFieldPanel />
    </div>
  )
}
