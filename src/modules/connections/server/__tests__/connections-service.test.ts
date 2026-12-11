import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CatalogToolkit, ComposioAccount, ComposioGateway } from "@/lib/composio/connections"
import type { NewToolConnectionRecord, ToolConnectionRecord } from "@/modules/connections/@types"
import { OFFERED_TOOLS } from "@/modules/connections/constants/connections"
import type { ToolConnectionRepository } from "@/modules/connections/server/connection-repository"
import { createConnectionsService, statusFromRecords } from "@/modules/connections/server/connections-service"

const subject = { userId: "user_1", sessionId: "session_1" }

function memoryRepository() {
  const records: ToolConnectionRecord[] = []
  let failing = false
  const repository: ToolConnectionRepository = {
    async listRecords(userId) {
      if (failing) throw new Error("store down")
      return records.filter((record) => record.userId === userId)
    },
    async insertRecord(record: NewToolConnectionRecord) {
      if (failing) throw new Error("store down")
      const stored = { ...record, id: `rec_${records.length + 1}`, sequence: records.length + 1, createdAt: new Date() }
      records.push(stored)
      return stored
    },
  }
  return { repository, records, fail: () => (failing = true) }
}

const NOTION: CatalogToolkit = { slug: "notion", name: "Notion", logo: null, description: "Notes", categories: ["Productivity"] }

let accounts: ComposioAccount[]
let gateway: ComposioGateway | null
let store: ReturnType<typeof memoryRepository>
const onChange = vi.fn()

function service() {
  return createConnectionsService({ repository: store.repository, getGateway: () => gateway, onChange })
}

beforeEach(() => {
  accounts = []
  store = memoryRepository()
  onChange.mockReset()
  gateway = {
    listAccounts: vi.fn(async () => accounts),
    createConnectLink: vi.fn(async () => "https://connect.test"),
    deleteAccount: vi.fn(async () => undefined),
    searchToolkits: vi.fn(async () => [{ ...NOTION, slug: "gmail", name: "Gmail" }, NOTION]),
    findToolkit: vi.fn(async (slug: string) => (slug === "notion" ? NOTION : null)),
  }
})

describe("statusFromRecords", () => {
  it("offers LinkedIn first and marks the job-search tools as recommended", () => {
    const status = statusFromRecords([])
    expect(status.state).toBe("not_decided")
    expect(status.tools.map(({ tool }) => tool.toolkit)).toEqual(OFFERED_TOOLS.map((tool) => tool.toolkit))
    expect(status.tools[0].tool.toolkit).toBe("linkedin")
    expect(status.tools.filter(({ tool }) => tool.recommended).map(({ tool }) => tool.toolkit)).toEqual([
      "linkedin",
      "gmail",
      "outlook",
      "googlecalendar",
    ])
  })
})

describe("createConnectionsService", () => {
  it("records an authorization with only the access the user chose", async () => {
    const result = await service().authorize(subject, { toolkit: "gmail", access: ["act", "read"] })
    expect(result).toMatchObject({ ok: true, value: { decision: "authorized", access: ["read", "act"] } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ type: "connections.authorized", toolkit: "gmail" }))
  })

  it("refuses access a tool does not offer, an empty choice, and an unknown toolkit", async () => {
    for (const input of [
      { toolkit: "github", access: ["act"] },
      { toolkit: "gmail", access: [] },
      { toolkit: "Not-A-Slug", access: ["read"] },
      { toolkit: "gmail", access: ["read", "read"] },
    ]) {
      expect(await service().authorize(subject, input)).toEqual({ ok: false, error: "invalid_input" })
    }
    expect(store.records).toHaveLength(0)
  })

  it("refuses to authorize when Composio is not configured", async () => {
    gateway = null
    expect(await service().authorize(subject, { toolkit: "gmail", access: ["read"] })).toEqual({
      ok: false,
      error: "connections_unavailable",
    })
  })

  it("lets a connection start only while an authorization is the latest decision", async () => {
    const connections = service()
    expect(await connections.canStartConnection("user_1", "linkedin")).toBe(false)
    await connections.authorize(subject, { toolkit: "linkedin", access: ["read"] })
    expect(await connections.canStartConnection("user_1", "linkedin")).toBe(true)
    expect(await connections.canStartConnection("user_2", "linkedin")).toBe(false)
    await connections.setAside(subject, { toolkit: "linkedin", decision: "skipped" })
    expect(await connections.canStartConnection("user_1", "linkedin")).toBe(false)
  })

  it("records a connection only after Composio reports an active account", async () => {
    const connections = service()
    await connections.authorize(subject, { toolkit: "gmail", access: ["read"] })
    accounts = [{ id: "ca_1", status: "INITIATED" }]
    expect(await connections.verify(subject, { toolkit: "gmail" })).toEqual({ ok: true, value: "pending" })
    accounts = [{ id: "ca_1", status: "ACTIVE" }]
    expect(await connections.verify(subject, { toolkit: "gmail" })).toEqual({ ok: true, value: "connected" })
    expect(store.records.at(-1)).toMatchObject({ decision: "connected", access: ["read"] })
    expect(await connections.verify(subject, { toolkit: "gmail" })).toEqual({ ok: true, value: "connected" })
    expect(store.records.filter((record) => record.decision === "connected")).toHaveLength(1)
  })

  it("never records a connection without an authorization", async () => {
    accounts = [{ id: "ca_1", status: "ACTIVE" }]
    expect(await service().verify(subject, { toolkit: "gmail" })).toEqual({ ok: false, error: "authorization_required" })
    expect(store.records).toHaveLength(0)
  })

  it("maps provider failures during verification", async () => {
    const connections = service()
    await connections.authorize(subject, { toolkit: "gmail", access: ["read"] })
    vi.mocked(gateway!.listAccounts).mockRejectedValue(new Error("down"))
    expect(await connections.verify(subject, { toolkit: "gmail" })).toEqual({ ok: false, error: "provider_unavailable" })
  })

  it("completes the stage when every tool is connected, skipped, deferred, or disconnected", async () => {
    const connections = service()
    await connections.setAside(subject, { toolkit: "slack", decision: "skipped" })
    expect((await connections.getStatus("user_1"))).toMatchObject({ ok: true, value: { state: "in_progress" } })
    await connections.authorize(subject, { toolkit: "gmail", access: ["read"] })
    const deferred = await connections.deferRemaining(subject)
    expect(deferred).toMatchObject({ ok: true, value: { state: "in_progress" } })
    const gmail = deferred.ok ? deferred.value.tools.find(({ tool }) => tool.toolkit === "gmail") : undefined
    expect(gmail).toMatchObject({ resolved: false, latest: { decision: "authorized" } })
    accounts = [{ id: "ca_1", status: "ACTIVE" }]
    await connections.verify(subject, { toolkit: "gmail" })
    expect(await connections.getStatus("user_1")).toMatchObject({ ok: true, value: { state: "decided" } })
    const slack = store.records.filter((record) => record.toolkit === "slack")
    expect(slack.map((record) => record.decision)).toEqual(["skipped"])
  })

  it("refuses to skip a connected tool until it is disconnected", async () => {
    const connections = service()
    await connections.authorize(subject, { toolkit: "gmail", access: ["read"] })
    accounts = [{ id: "ca_1", status: "ACTIVE" }]
    await connections.verify(subject, { toolkit: "gmail" })
    expect(await connections.setAside(subject, { toolkit: "gmail", decision: "skipped" })).toEqual({
      ok: false,
      error: "already_connected",
    })
    expect(await connections.authorize(subject, { toolkit: "gmail", access: ["act"] })).toEqual({
      ok: false,
      error: "already_connected",
    })
    expect(await connections.recordDisconnection(subject, "gmail")).toMatchObject({
      ok: true,
      value: { decision: "disconnected" },
    })
    expect(await connections.canStartConnection("user_1", "gmail")).toBe(false)
    expect(await connections.setAside(subject, { toolkit: "gmail", decision: "skipped" })).toMatchObject({ ok: true })
  })

  it("records nothing when disconnecting a tool that was never authorized", async () => {
    expect(await service().recordDisconnection(subject, "gmail")).toEqual({ ok: true, value: null })
    expect(store.records).toHaveLength(0)
  })

  it("fails closed when the store is unavailable", async () => {
    store.fail()
    const connections = service()
    expect(await connections.getStatus("user_1")).toEqual({ ok: false, error: "connections_store_unavailable" })
    expect(await connections.canStartConnection("user_1", "gmail")).toBe(false)
    expect(await connections.recordDisconnection(subject, "gmail")).toEqual({
      ok: false,
      error: "connections_store_unavailable",
    })
  })

  it("authorizes a Composio catalog toolkit only after the catalog confirms it", async () => {
    const connections = service()
    expect(await connections.authorize(subject, { toolkit: "notion", access: ["read"] })).toMatchObject({
      ok: true,
      value: { toolkit: "notion", decision: "authorized" },
    })
    expect(await connections.authorize(subject, { toolkit: "unknown_app", access: ["read"] })).toEqual({
      ok: false,
      error: "toolkit_unavailable",
    })
    expect(await connections.authorize(subject, { toolkit: "Not-A-Slug", access: ["read"] })).toEqual({
      ok: false,
      error: "invalid_input",
    })
    vi.mocked(gateway!.findToolkit).mockRejectedValue(new Error("down"))
    expect(await connections.authorize(subject, { toolkit: "airtable", access: ["read"] })).toEqual({
      ok: false,
      error: "provider_unavailable",
    })
    expect(store.records.map((record) => record.toolkit)).toEqual(["notion"])
  })

  it("lists catalog tools after the curated ones and needs them resolved to finish", async () => {
    const connections = service()
    for (const { tool } of statusFromRecords([]).tools) {
      await connections.setAside(subject, { toolkit: tool.toolkit, decision: "skipped" })
    }
    expect(await connections.getStatus("user_1")).toMatchObject({ ok: true, value: { state: "decided" } })
    await connections.authorize(subject, { toolkit: "notion", access: ["act"] })
    const status = await connections.getStatus("user_1")
    expect(status).toMatchObject({ ok: true, value: { state: "in_progress" } })
    const last = status.ok ? status.value.tools.at(-1) : undefined
    expect(last).toMatchObject({ tool: { toolkit: "notion", source: "catalog", recommended: false }, resolved: false })
    await connections.setAside(subject, { toolkit: "notion", decision: "deferred" })
    expect(await connections.getStatus("user_1")).toMatchObject({ ok: true, value: { state: "decided" } })
  })

  it("refuses to set aside a catalog toolkit the user never chose", async () => {
    expect(await service().setAside(subject, { toolkit: "notion", decision: "skipped" })).toEqual({
      ok: false,
      error: "invalid_input",
    })
  })

  it("searches the Composio catalog without repeating curated tools", async () => {
    const connections = service()
    expect(await connections.search({ query: "no" })).toEqual({ ok: true, value: [NOTION] })
    expect(await connections.search({ query: "  " })).toEqual({ ok: false, error: "invalid_input" })
    gateway = null
    expect(await connections.search({ query: "notion" })).toEqual({ ok: false, error: "connections_unavailable" })
  })

  it("describes catalog toolkits and skips curated or missing ones", async () => {
    expect(await service().describeCatalogToolkits(["gmail", "notion", "unknown_app"])).toEqual({ notion: NOTION })
  })
})
