import "server-only"
import { headers } from "next/headers"
import { getAuth } from "@/modules/identity/server/auth"

export async function getCurrentSession() {
  return getAuth().api.getSession({ headers: await headers() })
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
