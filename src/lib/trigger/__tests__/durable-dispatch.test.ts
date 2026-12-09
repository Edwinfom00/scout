import { describe, expect, it } from "vitest"
import { z } from "zod"
import { isValidDispatchRequest, unconfiguredDispatcher } from "@/lib/trigger/durable-dispatch"
import { createInMemoryDispatcher } from "@/lib/trigger/in-memory-dispatcher"
import { durableTaskPayload, opaqueId } from "@/lib/trigger/task-payload"

const request = {
  taskId: "execution.run-step",
  payload: { executionId: "exe_1", step: 2 },
  workKey: "exe_1:step:2",
}

describe("isValidDispatchRequest", () => {
  it("accepts a module-scoped task id and a bounded work key", () => {
    expect(isValidDispatchRequest(request)).toBe(true)
  })

  it.each(["run-step", "Execution.run-step", "execution.", "execution run"])(
    "rejects the task id %s",
    (taskId) => {
      expect(isValidDispatchRequest({ ...request, taskId })).toBe(false)
    },
  )

  it("rejects an empty or oversized work key", () => {
    expect(isValidDispatchRequest({ ...request, workKey: "" })).toBe(false)
    expect(isValidDispatchRequest({ ...request, workKey: "k".repeat(257) })).toBe(false)
  })

  it("rejects an invalid delay, too many tags, or a malformed tag", () => {
    expect(isValidDispatchRequest({ ...request, delayUntil: new Date("invalid") })).toBe(false)
    expect(isValidDispatchRequest({ ...request, tags: Array.from({ length: 11 }, (_, i) => `t${i}`) })).toBe(false)
    expect(isValidDispatchRequest({ ...request, tags: ["has space"] })).toBe(false)
  })
})

describe("unconfiguredDispatcher", () => {
  it("fails closed for dispatch and cancel", async () => {
    expect(await unconfiguredDispatcher.dispatch(request)).toEqual({ ok: false, reason: "unconfigured" })
    expect(await unconfiguredDispatcher.cancel("run_1")).toEqual({ ok: false, reason: "unconfigured" })
  })
})

describe("createInMemoryDispatcher", () => {
  it("returns the same run for a repeated work key", async () => {
    const dispatcher = createInMemoryDispatcher()

    const first = await dispatcher.dispatch(request)
    const second = await dispatcher.dispatch({ ...request, payload: { executionId: "exe_1", step: 3 } })

    expect(first).toEqual(second)
    expect(dispatcher.dispatched).toHaveLength(1)
  })

  it("fails the next call once when asked", async () => {
    const dispatcher = createInMemoryDispatcher()
    dispatcher.failNextWith("unavailable")

    expect(await dispatcher.dispatch(request)).toEqual({ ok: false, reason: "unavailable" })
    expect(await dispatcher.dispatch(request)).toMatchObject({ ok: true })
  })

  it("records cancellations", async () => {
    const dispatcher = createInMemoryDispatcher()

    await dispatcher.cancel("run_memory_1")

    expect(dispatcher.cancelled).toEqual(["run_memory_1"])
  })

  it("refuses an invalid request", async () => {
    expect(await createInMemoryDispatcher().dispatch({ ...request, taskId: "bad" })).toEqual({
      ok: false,
      reason: "invalid_request",
    })
  })
})

describe("durableTaskPayload", () => {
  const schema = durableTaskPayload({ executionId: opaqueId, step: z.number().int() })

  it("accepts opaque identifiers", () => {
    expect(schema.parse({ executionId: "exe_1", step: 2 })).toEqual({ executionId: "exe_1", step: 2 })
  })

  it("rejects unknown fields so content cannot ride along in a payload", () => {
    expect(() => schema.parse({ executionId: "exe_1", step: 2, cvText: "secret" })).toThrow()
  })

  it("rejects an identifier with free text", () => {
    expect(() => schema.parse({ executionId: "John Doe's CV", step: 2 })).toThrow()
  })
})
