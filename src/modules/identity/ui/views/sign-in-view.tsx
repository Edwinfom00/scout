import { getTranslations } from "next-intl/server"
import { getSearchParam, type SearchParams } from "@/lib/search-params"
import { AUTH_ERROR_PARAM, AUTH_ROUTES, AUTH_STATUS_PARAM } from "@/modules/identity/constants/routes"
import { redirectIfAuthenticated } from "@/modules/identity/server/queries"
import { AuthFooterLink } from "@/modules/identity/ui/components/auth-footer-link"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"
import { AuthStatusNotice } from "@/modules/identity/ui/components/auth-status-notice"
import { SignInSection } from "@/modules/identity/ui/components/sign-in-section"
import { SocialSignInButtons } from "@/modules/identity/ui/components/social-sign-in-buttons"

type SignInViewProps = {
  searchParams: Promise<SearchParams>
}

export async function SignInView({ searchParams }: SignInViewProps) {
  await redirectIfAuthenticated()
  const params = await searchParams
  const t = await getTranslations("auth.signIn")

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
      <div className="flex flex-col gap-6">
        <AuthStatusNotice
          status={getSearchParam(params, AUTH_STATUS_PARAM)}
          error={getSearchParam(params, AUTH_ERROR_PARAM)}
        />
        <SocialSignInButtons />
        <SignInSection />
      </div>
      <AuthFooterLink prompt={t("footerPrompt")} action={t("footerAction")} href={AUTH_ROUTES.signUp} />
    </div>
  )
}
