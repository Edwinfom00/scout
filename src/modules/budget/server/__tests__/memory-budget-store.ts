import type { UsageRecord } from "@/modules/budget/@types"
import { summarize } from "@/modules/budget/server/budget-period"
import type { BudgetStore } from "@/modules/budget/server/budget-store"

export function createMemoryBudgetStore(): BudgetStore & { records: UsageRecord[] } {
  const records: UsageRecord[] = []
  return {
    records,
    async reserve(request) {
      const period = records.filter((record) => record.userId === request.userId && record.periodStart.getTime() === request.periodStart.getTime())
      const summary = summarize(period, request.periodStart, request.ceilingSeconds)
      const existing = period.find((record) => record.workKind === request.workKind && record.workId === request.workId)
      if (existing) return { ok: true, record: existing, summary }
      if (summary.remainingSeconds < request.seconds) return { ok: false, reason: "budget_exhausted", summary }
      const record: UsageRecord = {
        id: `usage-${records.length + 1}`,
        userId: request.userId,
        periodStart: request.periodStart,
        workKind: request.workKind,
        workId: request.workId,
        reservedSeconds: request.seconds,
        chargedSeconds: 0,
        state: "reserved",
      }
      records.push(record)
      return { ok: true, record, summary: { ...summary, reservedSeconds: summary.reservedSeconds + request.seconds, remainingSeconds: summary.remainingSeconds - request.seconds } }
    },
    async settle(workKind, workId, chargedSeconds) {
      const record = records.find((candidate) => candidate.workKind === workKind && candidate.workId === workId && candidate.state === "reserved")
      if (!record) return null
      record.state = "settled"
      record.chargedSeconds = Math.min(record.reservedSeconds, Math.max(0, Math.ceil(chargedSeconds)))
      return record
    },
    async release(workKind, workId) {
      const record = records.find((candidate) => candidate.workKind === workKind && candidate.workId === workId && candidate.state === "reserved")
      if (record) record.state = "released"
    },
    async listPeriod(userId, periodStart) {
      return records.filter((record) => record.userId === userId && record.periodStart.getTime() === periodStart.getTime())
    },
  }
}
