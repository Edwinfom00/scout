import "server-only"
import type { GeographySubject } from "@/modules/geography/@types"

export type GeographyAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toGeographySubject(
  authSession: GeographyAuthSession,
): GeographySubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
