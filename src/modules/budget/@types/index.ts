import type { USAGE_STATES, USAGE_WORK_KINDS } from "@/modules/budget/constants/budget"

export type UsageWorkKind = (typeof USAGE_WORK_KINDS)[number]

export type UsageState = (typeof USAGE_STATES)[number]

export type UsageRecord = {
  id: string
  userId: string
  periodStart: Date
  workKind: UsageWorkKind
  workId: string
  reservedSeconds: number
  chargedSeconds: number
  state: UsageState
}

export type UsageSummary = {
  periodStart: Date
  ceilingSeconds: number
  chargedSeconds: number
  reservedSeconds: number
  remainingSeconds: number
}

export type ReservationOutcome =
  | { ok: true; record: UsageRecord; summary: UsageSummary }
  | { ok: false; reason: "budget_exhausted"; summary: UsageSummary }
