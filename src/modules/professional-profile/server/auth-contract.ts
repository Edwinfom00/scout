import "server-only"
import type { ProfileSubject } from "@/modules/professional-profile/@types"

export type ProfileAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toProfileSubject(authSession: ProfileAuthSession): ProfileSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
