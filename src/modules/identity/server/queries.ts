import "server-only"
import { getLocale } from "next-intl/server"
import { headers } from "next/headers"
import { redirect } from "@/i18n/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { getAuth } from "@/modules/identity/server/auth"

export function getSessionForHeaders(requestHeaders: Headers) {
  return getAuth().api.getSession({ headers: requestHeaders })
}

export async function getCurrentSession() {
  return getSessionForHeaders(await headers())
}

export async function redirectIfAuthenticated() {
  const session = await getCurrentSession()
  if (session) redirect({ href: AUTH_ROUTES.afterSignIn, locale: await getLocale() })
}

export class UnauthenticatedError extends Error {
  constructor() {
    super("Authentication required")
    this.name = "UnauthenticatedError"
  }
}

export async function requireSession() {
  const session = await getCurrentSession()

  if (!session) {
    throw new UnauthenticatedError()
  }

  return session
}
