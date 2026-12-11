import { getComposioGateway } from "@/lib/composio/client";
import { createComposioConnectionRoute } from "@/lib/composio/route-handler";
import { getAuthEnv } from "@/lib/server-env";
import { recordToolDisconnectionForSubject } from "@/modules/connections/server/connection-commands";
import { canStartToolConnection } from "@/modules/connections/server/queries";
import { getSessionForHeaders } from "@/modules/identity/server/queries";

export const { GET, POST, DELETE } = createComposioConnectionRoute({
  authenticate: async (request) =>
    (await getSessionForHeaders(request.headers))?.user.id ?? null,
  getGateway: getComposioGateway,
  getAppUrl: () => getAuthEnv().BETTER_AUTH_URL,
  canStart: canStartToolConnection,
  recordDisconnection: async (userId, toolkit) =>
    (
      await recordToolDisconnectionForSubject(
        { userId, sessionId: null },
        toolkit,
      )
    ).ok,
});
