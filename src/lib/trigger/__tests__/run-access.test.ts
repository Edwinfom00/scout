import { describe, expect, it, vi } from "vitest"
import {
  createInMemoryRunAccess,
  isValidRunAccessRequest,
  MAX_RUN_ACCESS_SECONDS,
  unconfiguredRunAccess,
} from "@/lib/trigger/run-access"
import { createTriggerRunAccess } from "@/lib/trigger/trigger-run-access"

vi.mock("@trigger.dev/sdk", () => ({ auth: { createPublicToken: vi.fn() }, configure: vi.fn() }))

const env = { TRIGGER_SECRET_KEY: "tr_dev_test" }
const fixedNow = () => new Date("2027-01-01T00:00:00Z")

describe("run access validation", () => {
  it("accepts run identifiers and bounded lifetimes only", () => {
    expect(isValidRunAccessRequest("run_abc123", 900)).toBe(true)
    expect(isValidRunAccessRequest("batch_abc", 900)).toBe(false)
    expect(isValidRunAccessRequest("run_abc", 10)).toBe(false)
    expect(isValidRunAccessRequest("run_abc", MAX_RUN_ACCESS_SECONDS + 1)).toBe(false)
  })

  it("fails closed when Trigger.dev is not configured", async () => {
    await expect(unconfiguredRunAccess.issueReadToken("run_abc", 900)).resolves.toEqual({
      ok: false,
      reason: "unconfigured",
    })
  })

  it("records tokens in the in-memory fake", async () => {
    const access = createInMemoryRunAccess(fixedNow)
    await expect(access.issueReadToken("run_abc", 60)).resolves.toEqual({
      ok: true,
      runId: "run_abc",
      accessToken: "memory_token_1",
      expiresAt: new Date("2027-01-01T00:01:00Z"),
    })
    expect(access.issued).toEqual([{ runId: "run_abc", lifetimeSeconds: 60 }])
  })
})

describe("createTriggerRunAccess", () => {
  it("mints a read token scoped to the single run with its expiry", async () => {
    const minter = { createPublicToken: vi.fn().mockResolvedValue("pk_token") }
    const outcome = await createTriggerRunAccess(env, minter, fixedNow).issueReadToken("run_abc", 900)

    expect(outcome).toEqual({
      ok: true,
      runId: "run_abc",
      accessToken: "pk_token",
      expiresAt: new Date("2027-01-01T00:15:00Z"),
    })
    expect(minter.createPublicToken).toHaveBeenCalledWith({
      scopes: { read: { runs: ["run_abc"] } },
      expirationTime: Math.floor(new Date("2027-01-01T00:15:00Z").getTime() / 1000),
    })
  })

  it("refuses invalid requests without calling Trigger.dev and reports failures as unavailable", async () => {
    const minter = { createPublicToken: vi.fn().mockRejectedValue(new Error("down")) }
    const access = createTriggerRunAccess(env, minter, fixedNow)
    await expect(access.issueReadToken("nope", 900)).resolves.toEqual({ ok: false, reason: "invalid_request" })
    expect(minter.createPublicToken).not.toHaveBeenCalled()
    await expect(access.issueReadToken("run_abc", 900)).resolves.toEqual({ ok: false, reason: "unavailable" })
  })
})
