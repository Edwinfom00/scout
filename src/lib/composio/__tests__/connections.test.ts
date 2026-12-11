import { describe, expect, it, vi } from "vitest"
import {
  disconnect,
  getConnectionStatus,
  startConnection,
  toConnectionStatus,
  type ComposioAccount,
  type ComposioGateway,
} from "@/lib/composio/connections"
import { ComposioToolkit } from "@/lib/composio/toolkits"

function createGateway(accounts: readonly ComposioAccount[] = []): ComposioGateway {
  return {
    listAccounts: vi.fn(async () => accounts),
    createConnectLink: vi.fn(async () => "https://connect.composio.dev/link/ln_test"),
    deleteAccount: vi.fn(async () => undefined),
    searchToolkits: vi.fn(async () => []),
    findToolkit: vi.fn(async () => null),
  }
}

describe("toConnectionStatus", () => {
  it("prefers an active account, then a pending one", () => {
    expect(toConnectionStatus([{ id: "a", status: "EXPIRED" }, { id: "b", status: "ACTIVE" }])).toBe("connected")
    expect(toConnectionStatus([{ id: "a", status: "INITIATED" }])).toBe("pending")
    expect(toConnectionStatus([{ id: "a", status: "REVOKED" }])).toBe("disconnected")
    expect(toConnectionStatus([])).toBe("disconnected")
  })
})

describe("connection use cases", () => {
  it("fails closed when Composio is not configured", async () => {
    await expect(getConnectionStatus(null, "user", ComposioToolkit.Gmail)).resolves.toEqual({ ok: false, error: "unconfigured" })
    await expect(startConnection(null, "user", ComposioToolkit.Gmail, "https://scout.test/")).resolves.toEqual({
      ok: false,
      error: "unconfigured",
    })
    await expect(disconnect(null, "user", ComposioToolkit.Gmail)).resolves.toEqual({ ok: false, error: "unconfigured" })
  })

  it("reads the status for the user and toolkit", async () => {
    const gateway = createGateway([{ id: "ca_1", status: "ACTIVE" }])
    await expect(getConnectionStatus(gateway, "user", ComposioToolkit.Gmail)).resolves.toEqual({ ok: true, value: "connected" })
    expect(gateway.listAccounts).toHaveBeenCalledWith("user", "gmail")
  })

  it("returns the Connect Link and treats a missing link as unavailable", async () => {
    const gateway = createGateway()
    await expect(startConnection(gateway, "user", ComposioToolkit.GitHub, "https://scout.test/")).resolves.toEqual({
      ok: true,
      value: "https://connect.composio.dev/link/ln_test",
    })
    expect(gateway.createConnectLink).toHaveBeenCalledWith("user", "github", "https://scout.test/")
    vi.mocked(gateway.createConnectLink).mockResolvedValueOnce(null)
    await expect(startConnection(gateway, "user", ComposioToolkit.GitHub, "https://scout.test/")).resolves.toEqual({
      ok: false,
      error: "unavailable",
    })
  })

  it("deletes only live and pending accounts on disconnect", async () => {
    const gateway = createGateway([
      { id: "ca_active", status: "ACTIVE" },
      { id: "ca_pending", status: "INITIATED" },
      { id: "ca_revoked", status: "REVOKED" },
    ])
    await expect(disconnect(gateway, "user", ComposioToolkit.Slack)).resolves.toEqual({ ok: true, value: "disconnected" })
    expect(vi.mocked(gateway.deleteAccount).mock.calls.map(([id]) => id)).toEqual(["ca_active", "ca_pending"])
  })

  it("maps provider errors to unavailable", async () => {
    const gateway = createGateway()
    vi.mocked(gateway.listAccounts).mockRejectedValueOnce(new Error("boom"))
    await expect(getConnectionStatus(gateway, "user", ComposioToolkit.Gmail)).resolves.toEqual({ ok: false, error: "unavailable" })
  })
})
