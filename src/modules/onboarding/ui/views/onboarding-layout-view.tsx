import { useTranslations } from "next-intl"
import { ScoutLogo } from "@/components/brand"
import { LocaleSwitcher } from "@/components/shared/locale-switcher"
import { ThemeSwitcher } from "@/components/shared/theme-switcher"
import { Separator } from "@/components/ui/separator"
import { Link } from "@/i18n/navigation"
import { SignOutButton } from "@/modules/identity/ui/components/sign-out-button"
import { ONBOARDING_ROUTES } from "@/modules/onboarding/constants/routes"

type OnboardingLayoutViewProps = {
  children: React.ReactNode
}

export function OnboardingLayoutView({ children }: OnboardingLayoutViewProps) {
  const t = useTranslations("onboarding.shell")

  return (
    <div data-hidden-scrollbars="" className="flex min-h-svh flex-1 flex-col bg-background">
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
        <Link
          href={ONBOARDING_ROUTES.onboarding}
          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ScoutLogo className="text-xl" />
        </Link>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeSwitcher />
          <Separator orientation="vertical" className="mx-1 h-5" />
          <SignOutButton label={t("signOut")} pendingLabel={t("signingOut")} />
        </div>
      </header>
      {children}
    </div>
  )
}
