import "server-only"
import type { ConsentSubject } from "@/modules/consent/@types"

export type ConsentAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toConsentSubject(authSession: ConsentAuthSession): ConsentSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
