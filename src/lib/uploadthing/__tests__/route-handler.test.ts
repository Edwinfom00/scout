import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NextRequest } from "next/server"

const mocks = vi.hoisted(() => ({
  getUploadThingEnv: vi.fn(),
  createRouteHandler: vi.fn(),
  GET: vi.fn(),
  POST: vi.fn(),
}))

vi.mock("next/server", () => ({ connection: async () => undefined }))

vi.mock("@/lib/server-env", () => ({ getUploadThingEnv: mocks.getUploadThingEnv }))

vi.mock("uploadthing/next", () => ({ createRouteHandler: mocks.createRouteHandler }))

const { UPLOADS_UNAVAILABLE_ERROR, createUploadRouteHandler } = await import("@/lib/uploadthing/route-handler")

const request = new Request("https://scout.test/api/uploadthing") as NextRequest

const router = {}

beforeEach(() => {
  mocks.getUploadThingEnv.mockReset()
  mocks.createRouteHandler.mockReset()
  mocks.createRouteHandler.mockReturnValue({ GET: mocks.GET, POST: mocks.POST })
})

describe("createUploadRouteHandler", () => {
  it("answers 503 without contacting UploadThing when the token is unset", async () => {
    mocks.getUploadThingEnv.mockReturnValue(null)
    const handler = createUploadRouteHandler(router)

    for (const response of [await handler.GET(request), await handler.POST(request)]) {
      expect(response.status).toBe(503)
      expect(response.headers.get("Cache-Control")).toBe("no-store")
      await expect(response.json()).resolves.toEqual({ error: UPLOADS_UNAVAILABLE_ERROR })
    }
    expect(mocks.createRouteHandler).not.toHaveBeenCalled()
  })

  it("delegates to one UploadThing handler built with the validated token", async () => {
    mocks.getUploadThingEnv.mockReturnValue({ UPLOADTHING_TOKEN: "token" })
    mocks.GET.mockResolvedValue(new Response("config"))
    mocks.POST.mockResolvedValue(new Response("upload"))
    const handler = createUploadRouteHandler(router)

    await expect((await handler.GET(request)).text()).resolves.toBe("config")
    await expect((await handler.POST(request)).text()).resolves.toBe("upload")
    expect(mocks.createRouteHandler).toHaveBeenCalledTimes(1)
    expect(mocks.createRouteHandler).toHaveBeenCalledWith({ router, config: { token: "token" } })
  })
})
