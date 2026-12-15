import { describe, expect, it } from "vitest"
import { weeklyPeriodStart } from "@/modules/budget/server/budget-period"
import { createBudgetService } from "@/modules/budget/server/budget-service"
import { createMemoryBudgetStore } from "@/modules/budget/server/__tests__/memory-budget-store"

const MONDAY = new Date("2026-12-14T00:00:00Z")

describe("weekly period", () => {
  it.each([
    ["2026-12-14T00:00:00Z", MONDAY],
    ["2026-12-17T15:30:00Z", MONDAY],
    ["2026-12-20T23:59:59Z", MONDAY],
    ["2026-12-21T00:00:00Z", new Date("2026-12-21T00:00:00Z")],
  ])("starts the period containing %s on Monday UTC", (at, expected) => {
    expect(weeklyPeriodStart(new Date(at))).toEqual(expected)
  })
})

describe("budget service", () => {
  const user = "u1"

  function setup(at = new Date("2026-12-15T10:00:00Z")) {
    const store = createMemoryBudgetStore()
    return { store, service: createBudgetService({ store, clock: () => at }) }
  }

  it("reserves before work, settles actual time, and never charges more than reserved", async () => {
    const { service } = setup()
    expect((await service.reserve(user, "opportunity_search", "r1", 120)).ok).toBe(true)
    expect(await service.summary(user)).toMatchObject({ reservedSeconds: 120, remainingSeconds: 17_880 })
    expect((await service.settle("opportunity_search", "r1", 500_000))?.chargedSeconds).toBe(120)
    expect(await service.summary(user)).toMatchObject({ chargedSeconds: 120, reservedSeconds: 0, remainingSeconds: 17_880 })
  })

  it("is idempotent per work item and refuses reservations above the ceiling", async () => {
    const { service } = setup()
    await service.reserve(user, "opportunity_search", "r1", 17_990)
    expect((await service.reserve(user, "opportunity_search", "r1", 17_990)).ok).toBe(true)
    expect(await service.reserve(user, "opportunity_search", "r2", 60)).toMatchObject({ ok: false, reason: "budget_exhausted", summary: { remainingSeconds: 10 } })
  })

  it("returns released reservations to the remaining balance", async () => {
    const { service } = setup()
    await service.reserve(user, "opportunity_search", "r1", 600)
    await service.release("opportunity_search", "r1")
    expect((await service.summary(user)).remainingSeconds).toBe(18_000)
  })

  it("isolates users and periods", async () => {
    const { service, store } = setup()
    await service.reserve(user, "opportunity_search", "r1", 18_000)
    expect((await service.reserve("u2", "opportunity_search", "r2", 60)).ok).toBe(true)
    const nextWeek = createBudgetService({ store, clock: () => new Date("2026-12-22T10:00:00Z") })
    expect((await nextWeek.summary(user)).remainingSeconds).toBe(18_000)
  })
})
