import { beforeEach, describe, expect, it, vi } from "vitest"

const sdk = vi.hoisted(() => {
  class ApiError extends Error {
    constructor(readonly status: number | undefined) {
      super(`status ${status}`)
    }
  }

  return {
    ApiError,
    configure: vi.fn(),
    trigger: vi.fn(),
    cancel: vi.fn(),
  }
})

vi.mock("@trigger.dev/sdk", () => ({
  ApiError: sdk.ApiError,
  configure: sdk.configure,
  tasks: { trigger: sdk.trigger },
  runs: { cancel: sdk.cancel },
}))

const { classifyTriggerError, createTriggerDispatcher } = await import("@/lib/trigger/trigger-dispatcher")

const env = { TRIGGER_SECRET_KEY: "tr_dev_abc123" }

const request = {
  taskId: "professional-profile.cv-import",
  payload: { importId: "imp_1" },
  workKey: "cv-import:imp_1",
}

beforeEach(() => {
  sdk.configure.mockReset()
  sdk.trigger.mockReset()
  sdk.cancel.mockReset()
})

describe("createTriggerDispatcher", () => {
  it("configures the SDK with the validated secret key", () => {
    createTriggerDispatcher(env)

    expect(sdk.configure).toHaveBeenCalledWith({ accessToken: "tr_dev_abc123" })
  })

  it("dispatches with the work key as the idempotency key and returns the run id", async () => {
    sdk.trigger.mockResolvedValue({ id: "run_123" })
    const delayUntil = new Date("2027-01-01T00:00:00Z")

    const outcome = await createTriggerDispatcher(env).dispatch({
      ...request,
      delayUntil,
      concurrencyKey: "tenant_1",
      tags: ["tenant_1"],
    })

    expect(outcome).toEqual({ ok: true, runId: "run_123" })
    expect(sdk.trigger).toHaveBeenCalledWith("professional-profile.cv-import", { importId: "imp_1" }, {
      idempotencyKey: "cv-import:imp_1",
      delay: delayUntil,
      concurrencyKey: "tenant_1",
      tags: ["tenant_1"],
    })
  })

  it("refuses an invalid request without calling Trigger.dev", async () => {
    const outcome = await createTriggerDispatcher(env).dispatch({ ...request, workKey: "has spaces" })

    expect(outcome).toEqual({ ok: false, reason: "invalid_request" })
    expect(sdk.trigger).not.toHaveBeenCalled()
  })

  it("reports an outage as unavailable so the outbox keeps the intent", async () => {
    sdk.trigger.mockRejectedValue(new TypeError("fetch failed"))

    expect(await createTriggerDispatcher(env).dispatch(request)).toEqual({ ok: false, reason: "unavailable" })
  })

  it("reports a cancel failure without throwing", async () => {
    sdk.cancel.mockRejectedValue(new sdk.ApiError(404))

    expect(await createTriggerDispatcher(env).cancel("run_123")).toEqual({ ok: false, reason: "rejected" })
  })

  it("cancels a run", async () => {
    sdk.cancel.mockResolvedValue({ id: "run_123" })

    expect(await createTriggerDispatcher(env).cancel("run_123")).toEqual({ ok: true })
    expect(sdk.cancel).toHaveBeenCalledWith("run_123")
  })
})

describe("classifyTriggerError", () => {
  it.each([
    [400, "rejected"],
    [401, "rejected"],
    [404, "rejected"],
    [422, "rejected"],
    [408, "unavailable"],
    [429, "unavailable"],
    [500, "unavailable"],
    [503, "unavailable"],
  ] as const)("maps status %i to %s", (status, reason) => {
    expect(classifyTriggerError(new sdk.ApiError(status))).toBe(reason)
  })

  it("treats an API error without a status as unavailable", () => {
    expect(classifyTriggerError(new sdk.ApiError(undefined))).toBe("unavailable")
  })
})
