import "server-only";
import { z } from "zod";
import {
  disconnect,
  getConnectionStatus,
  startConnection,
  type ComposioFailure,
  type ComposioGateway,
} from "@/lib/composio/connections";
import {
  COMPOSIO_ERRORS,
  isComposioToolkit,
  type ComposioErrorCode,
  type ComposioToolkit,
} from "@/lib/composio/toolkits";

export type ComposioRouteDependencies = {
  authenticate: (request: Request) => Promise<string | null>;
  getGateway: () => ComposioGateway | null;
  getAppUrl: () => string;
  canStart: (userId: string, toolkit: ComposioToolkit) => Promise<boolean>;
  recordDisconnection: (
    userId: string,
    toolkit: ComposioToolkit,
  ) => Promise<boolean>;
};

type ComposioRouteContext = { params: Promise<{ toolkit: string }> };

const NO_STORE = { "Cache-Control": "no-store" };

const FAILURE_RESPONSES: Record<
  ComposioFailure,
  { error: ComposioErrorCode; status: number }
> = {
  unconfigured: { error: COMPOSIO_ERRORS.unconfigured, status: 503 },
  unavailable: { error: COMPOSIO_ERRORS.unavailable, status: 502 },
};

const startConnectionBodySchema = z.object({
  returnTo: z
    .string()
    .max(2048)
    .regex(/^\/(?![/\\])[^\\\s]*$/)
    .default("/"),
});

function respond(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

function fail(error: ComposioErrorCode, status: number): Response {
  return respond({ error }, status);
}

function failWith(failure: ComposioFailure): Response {
  const { error, status } = FAILURE_RESPONSES[failure];
  return fail(error, status);
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function createComposioConnectionRoute(
  dependencies: ComposioRouteDependencies,
) {
  async function resolve(
    request: Request,
    context: ComposioRouteContext,
  ): Promise<{ userId: string; toolkit: ComposioToolkit } | Response> {
    const userId = await dependencies.authenticate(request);
    if (!userId) return fail(COMPOSIO_ERRORS.unauthenticated, 401);
    const { toolkit } = await context.params;
    if (!isComposioToolkit(toolkit))
      return fail(COMPOSIO_ERRORS.unknownToolkit, 404);
    return { userId, toolkit };
  }

  return {
    async GET(
      request: Request,
      context: ComposioRouteContext,
    ): Promise<Response> {
      const target = await resolve(request, context);
      if (target instanceof Response) return target;
      const result = await getConnectionStatus(
        dependencies.getGateway(),
        target.userId,
        target.toolkit,
      );
      return result.ok
        ? respond({ status: result.value })
        : failWith(result.error);
    },

    async POST(
      request: Request,
      context: ComposioRouteContext,
    ): Promise<Response> {
      const target = await resolve(request, context);
      if (target instanceof Response) return target;
      const body = startConnectionBodySchema.safeParse(await readJson(request));
      if (!body.success) return fail(COMPOSIO_ERRORS.invalidRequest, 400);
      if (!(await dependencies.canStart(target.userId, target.toolkit)))
        return fail(COMPOSIO_ERRORS.authorizationRequired, 403);
      const callbackUrl = new URL(
        body.data.returnTo,
        dependencies.getAppUrl(),
      ).toString();
      const result = await startConnection(
        dependencies.getGateway(),
        target.userId,
        target.toolkit,
        callbackUrl,
      );
      return result.ok
        ? respond({ redirectUrl: result.value })
        : failWith(result.error);
    },

    async DELETE(
      request: Request,
      context: ComposioRouteContext,
    ): Promise<Response> {
      const target = await resolve(request, context);
      if (target instanceof Response) return target;
      if (
        !(await dependencies.recordDisconnection(
          target.userId,
          target.toolkit,
        ))
      )
        return fail(COMPOSIO_ERRORS.stateUnavailable, 503);
      const result = await disconnect(
        dependencies.getGateway(),
        target.userId,
        target.toolkit,
      );
      return result.ok
        ? respond({ status: result.value })
        : respond({ status: "disconnected", providerCleanup: "pending" });
    },
  };
}
