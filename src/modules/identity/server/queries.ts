import "server-only"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { getAuth } from "@/modules/identity/server/auth"

export async function getCurrentSession() {
  const requestHeaders = await headers()
  return getAuth().api.getSession({ headers: requestHeaders })
}

export async function redirectIfAuthenticated() {
  const session = await getCurrentSession()
  if (session) redirect(AUTH_ROUTES.afterSignIn)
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
