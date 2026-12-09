import "server-only"
import { connection, type NextRequest } from "next/server"
import { createRouteHandler, type FileRouter } from "uploadthing/next"
import { getUploadThingEnv } from "@/lib/server-env"

export const UPLOADS_UNAVAILABLE_ERROR = "uploads_unavailable"

type UploadRouteHandlers = ReturnType<typeof createRouteHandler>

function uploadsUnavailable(): Response {
  return Response.json(
    { error: UPLOADS_UNAVAILABLE_ERROR },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  )
}

export function createUploadRouteHandler<TRouter extends FileRouter>(router: TRouter) {
  let handlers: UploadRouteHandlers | undefined

  function resolveHandlers(): UploadRouteHandlers | null {
    if (handlers) return handlers
    const env = getUploadThingEnv()
    if (!env) return null
    handlers = createRouteHandler({ router, config: { token: env.UPLOADTHING_TOKEN } })
    return handlers
  }

  return {
    async GET(request: NextRequest): Promise<Response> {
      await connection()
      const resolved = resolveHandlers()
      return resolved ? resolved.GET(request) : uploadsUnavailable()
    },

    async POST(request: NextRequest): Promise<Response> {
      await connection()
      const resolved = resolveHandlers()
      return resolved ? resolved.POST(request) : uploadsUnavailable()
    },
  }
}
