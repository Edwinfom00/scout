import "server-only"
import type { MatchSubject } from "@/modules/matching/@types"

export type MatchingAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toMatchSubject(authSession: MatchingAuthSession): MatchSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
