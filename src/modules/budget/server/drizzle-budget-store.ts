import "server-only"
import { and, eq, sql } from "drizzle-orm"
import { autonomousUsage } from "@/db/budget-schema"
import type { TransactionalDatabase } from "@/db/transactional"
import type { UsageRecord, UsageState, UsageWorkKind } from "@/modules/budget/@types"
import { summarize } from "@/modules/budget/server/budget-period"
import type { BudgetStore } from "@/modules/budget/server/budget-store"

type UsageRow = typeof autonomousUsage.$inferSelect

function toRecord(row: UsageRow): UsageRecord {
  return {
    id: row.id,
    userId: row.userId,
    periodStart: row.periodStart,
    workKind: row.workKind as UsageWorkKind,
    workId: row.workId,
    reservedSeconds: row.reservedSeconds,
    chargedSeconds: row.chargedSeconds,
    state: row.state as UsageState,
  }
}

export function createDrizzleBudgetStore(db: TransactionalDatabase): BudgetStore {
  return {
    async reserve(request) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`budget:${request.userId}`}, 0))`)
        const rows = await tx
          .select()
          .from(autonomousUsage)
          .where(and(eq(autonomousUsage.userId, request.userId), eq(autonomousUsage.periodStart, request.periodStart)))
        const existing = rows.find((row) => row.workKind === request.workKind && row.workId === request.workId)
        const summary = summarize(rows, request.periodStart, request.ceilingSeconds)
        if (existing) return { ok: true as const, record: toRecord(existing), summary }
        if (summary.remainingSeconds < request.seconds) return { ok: false as const, reason: "budget_exhausted" as const, summary }
        const [created] = await tx
          .insert(autonomousUsage)
          .values({
            userId: request.userId,
            periodStart: request.periodStart,
            workKind: request.workKind,
            workId: request.workId,
            reservedSeconds: request.seconds,
          })
          .returning()
        return {
          ok: true as const,
          record: toRecord(created),
          summary: { ...summary, reservedSeconds: summary.reservedSeconds + request.seconds, remainingSeconds: summary.remainingSeconds - request.seconds },
        }
      })
    },

    async settle(workKind, workId, chargedSeconds, at) {
      const [row] = await db
        .update(autonomousUsage)
        .set({
          state: "settled",
          chargedSeconds: sql`least(${autonomousUsage.reservedSeconds}, ${Math.max(0, Math.ceil(chargedSeconds))})`,
          settledAt: at,
        })
        .where(and(eq(autonomousUsage.workKind, workKind), eq(autonomousUsage.workId, workId), eq(autonomousUsage.state, "reserved")))
        .returning()
      return row ? toRecord(row) : null
    },

    async release(workKind, workId, at) {
      await db
        .update(autonomousUsage)
        .set({ state: "released", settledAt: at })
        .where(and(eq(autonomousUsage.workKind, workKind), eq(autonomousUsage.workId, workId), eq(autonomousUsage.state, "reserved")))
    },

    async listPeriod(userId, periodStart) {
      const rows = await db
        .select()
        .from(autonomousUsage)
        .where(and(eq(autonomousUsage.userId, userId), eq(autonomousUsage.periodStart, periodStart)))
      return rows.map(toRecord)
    },
  }
}
