import type { ReservationOutcome, UsageRecord, UsageWorkKind } from "@/modules/budget/@types"

export type ReserveRequest = {
  userId: string
  periodStart: Date
  workKind: UsageWorkKind
  workId: string
  seconds: number
  ceilingSeconds: number
}

export type BudgetStore = {
  reserve(request: ReserveRequest): Promise<ReservationOutcome>
  settle(workKind: UsageWorkKind, workId: string, chargedSeconds: number, at: Date): Promise<UsageRecord | null>
  release(workKind: UsageWorkKind, workId: string, at: Date): Promise<void>
  listPeriod(userId: string, periodStart: Date): Promise<UsageRecord[]>
}
