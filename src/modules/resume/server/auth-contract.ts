import "server-only"
import type { ResumeSubject } from "@/modules/resume/@types"
import { cleanHolderName } from "@/modules/resume/server/resume-content"

export type ResumeAuthSession = {
  user: { id: string; name?: string | null }
  session: { id: string }
}

export function toResumeSubject(authSession: ResumeAuthSession): ResumeSubject {
  return {
    userId: authSession.user.id,
    sessionId: authSession.session.id,
    holderName: cleanHolderName(authSession.user.name),
  }
}
