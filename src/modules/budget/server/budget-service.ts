import type { ReservationOutcome, UsageRecord, UsageSummary, UsageWorkKind } from "@/modules/budget/@types"
import { WEEKLY_AUTONOMOUS_CEILING_SECONDS } from "@/modules/budget/constants/budget"
import { summarize, weeklyPeriodStart } from "@/modules/budget/server/budget-period"
import type { BudgetStore } from "@/modules/budget/server/budget-store"

export function createBudgetService({ store, clock = () => new Date() }: { store: BudgetStore; clock?: () => Date }) {
  return {
    reserve(userId: string, workKind: UsageWorkKind, workId: string, seconds: number): Promise<ReservationOutcome> {
      return store.reserve({
        userId,
        periodStart: weeklyPeriodStart(clock()),
        workKind,
        workId,
        seconds: Math.max(1, Math.ceil(seconds)),
        ceilingSeconds: WEEKLY_AUTONOMOUS_CEILING_SECONDS,
      })
    },
    settle(workKind: UsageWorkKind, workId: string, activeMs: number): Promise<UsageRecord | null> {
      return store.settle(workKind, workId, activeMs / 1000, clock())
    },
    release(workKind: UsageWorkKind, workId: string): Promise<void> {
      return store.release(workKind, workId, clock())
    },
    async summary(userId: string): Promise<UsageSummary> {
      const periodStart = weeklyPeriodStart(clock())
      return summarize(await store.listPeriod(userId, periodStart), periodStart, WEEKLY_AUTONOMOUS_CEILING_SECONDS)
    },
  }
}

export type BudgetService = ReturnType<typeof createBudgetService>
