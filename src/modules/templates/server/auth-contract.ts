import "server-only"
import type { TemplatesSubject } from "@/modules/templates/@types"

export type TemplatesAuthSession = {
  user: { id: string }
  session: { id: string }
}

export function toTemplatesSubject(authSession: TemplatesAuthSession): TemplatesSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id }
}
