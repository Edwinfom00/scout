import "server-only";
import type { ConnectionsSubject } from "@/modules/connections/@types";

export type ConnectionsAuthSession = {
  user: { id: string };
  session: { id: string };
};

export function toConnectionsSubject(
  authSession: ConnectionsAuthSession,
): ConnectionsSubject {
  return { 
    userId: authSession.user.id, 
    sessionId: authSession.session.id 
  };
}
