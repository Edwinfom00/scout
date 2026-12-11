import "server-only";
import type { TargetingSubject } from "@/modules/targeting/@types";

export type TargetingAuthSession = {
  user: { id: string };
  session: { id: string };
};

export function toTargetingSubject(
  authSession: TargetingAuthSession,
): TargetingSubject {
  return { userId: authSession.user.id, sessionId: authSession.session.id };
}
