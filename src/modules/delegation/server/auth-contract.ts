import "server-only"
import type { DelegationSubject } from "@/modules/delegation/@types"

export type DelegationAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toDelegationSubject(authSession: DelegationAuthSession): DelegationSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
