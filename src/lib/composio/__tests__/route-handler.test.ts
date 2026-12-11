import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ComposioGateway } from "@/lib/composio/connections"

const { createComposioConnectionRoute } = await import("@/lib/composio/route-handler")

const gateway: ComposioGateway = {
  listAccounts: vi.fn(),
  createConnectLink: vi.fn(),
  deleteAccount: vi.fn(),
  searchToolkits: vi.fn(),
  findToolkit: vi.fn(),
}

const authenticate = vi.fn<(request: Request) => Promise<string | null>>()

const getGateway = vi.fn<() => ComposioGateway | null>()

const canStart = vi.fn<(userId: string, toolkit: string) => Promise<boolean>>()

const recordDisconnection = vi.fn<(userId: string, toolkit: string) => Promise<boolean>>()

const route = createComposioConnectionRoute({
  authenticate,
  getGateway,
  getAppUrl: () => "https://scout.test",
  canStart,
  recordDisconnection,
})

const url = "https://scout.test/api/composio/connections/gmail"

function context(toolkit: string) {
  return { params: Promise.resolve({ toolkit }) }
}

function post(body: unknown) {
  return new Request(url, { method: "POST", body: JSON.stringify(body) })
}

beforeEach(() => {
  vi.resetAllMocks()
  authenticate.mockResolvedValue("user_1")
  getGateway.mockReturnValue(gateway)
  canStart.mockResolvedValue(true)
  recordDisconnection.mockResolvedValue(true)
})

describe("createComposioConnectionRoute", () => {
  it("rejects a signed-out caller before contacting Composio", async () => {
    authenticate.mockResolvedValue(null)
    const response = await route.GET(new Request(url), context("gmail"))
    expect(response.status).toBe(401)
    expect(getGateway).not.toHaveBeenCalled()
  })

  it("rejects a malformed toolkit slug", async () => {
    const response = await route.GET(new Request(url), context("Not-A-Slug"))
    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ error: "unknown_toolkit" })
  })

  it("answers 503 with no-store when Composio is not configured", async () => {
    getGateway.mockReturnValue(null)
    const response = await route.GET(new Request(url), context("gmail"))
    expect(response.status).toBe(503)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    await expect(response.json()).resolves.toEqual({ error: "connections_unavailable" })
  })

  it("returns the signed-in user's status", async () => {
    vi.mocked(gateway.listAccounts).mockResolvedValue([{ id: "ca_1", status: "ACTIVE" }])
    const response = await route.GET(new Request(url), context("gmail"))
    await expect(response.json()).resolves.toEqual({ status: "connected" })
    expect(gateway.listAccounts).toHaveBeenCalledWith("user_1", "gmail")
  })

  it("builds the callback on the app origin from a relative return path", async () => {
    vi.mocked(gateway.createConnectLink).mockResolvedValue("https://connect.composio.dev/link/ln_1")
    const response = await route.POST(post({ returnTo: "/en/settings?tab=connections" }), context("gmail"))
    await expect(response.json()).resolves.toEqual({ redirectUrl: "https://connect.composio.dev/link/ln_1" })
    expect(gateway.createConnectLink).toHaveBeenCalledWith("user_1", "gmail", "https://scout.test/en/settings?tab=connections")
  })

  it("refuses an absolute or protocol-relative return path", async () => {
    for (const returnTo of ["https://evil.test/", "//evil.test/", "/\\evil.test"]) {
      const response = await route.POST(post({ returnTo }), context("gmail"))
      expect(response.status).toBe(400)
    }
    expect(gateway.createConnectLink).not.toHaveBeenCalled()
  })

  it("disconnects the signed-in user's accounts", async () => {
    vi.mocked(gateway.listAccounts).mockResolvedValue([{ id: "ca_1", status: "ACTIVE" }])
    const response = await route.DELETE(new Request(url, { method: "DELETE" }), context("gmail"))
    await expect(response.json()).resolves.toEqual({ status: "disconnected" })
    expect(gateway.deleteAccount).toHaveBeenCalledWith("ca_1")
  })

  it("refuses to start a connection without a current authorization", async () => {
    canStart.mockResolvedValue(false)
    const response = await route.POST(post({ returnTo: "/en/onboarding" }), context("linkedin"))
    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: "authorization_required" })
    expect(canStart).toHaveBeenCalledWith("user_1", "linkedin")
    expect(gateway.createConnectLink).not.toHaveBeenCalled()
  })

  it("records the revocation before asking Composio to delete accounts", async () => {
    const order: string[] = []
    recordDisconnection.mockImplementation(async () => {
      order.push("record")
      return true
    })
    vi.mocked(gateway.listAccounts).mockImplementation(async () => {
      order.push("provider")
      return []
    })
    await route.DELETE(new Request(url, { method: "DELETE" }), context("gmail"))
    expect(order).toEqual(["record", "provider"])
  })

  it("does not contact Composio when the revocation cannot be recorded", async () => {
    recordDisconnection.mockResolvedValue(false)
    const response = await route.DELETE(new Request(url, { method: "DELETE" }), context("gmail"))
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({ error: "connection_state_unavailable" })
    expect(gateway.listAccounts).not.toHaveBeenCalled()
  })

  it("keeps the Scout revocation and reports pending cleanup when Composio fails", async () => {
    vi.mocked(gateway.listAccounts).mockRejectedValue(new Error("down"))
    const response = await route.DELETE(new Request(url, { method: "DELETE" }), context("gmail"))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ status: "disconnected", providerCleanup: "pending" })
  })
})
