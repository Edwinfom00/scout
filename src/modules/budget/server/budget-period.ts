export function weeklyPeriodStart(now: Date): Date {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const daysSinceMonday = (start.getUTCDay() + 6) % 7
  start.setUTCDate(start.getUTCDate() - daysSinceMonday)
  return start
}

export function summarize(
  records: readonly { chargedSeconds: number; reservedSeconds: number; state: string }[],
  periodStart: Date,
  ceilingSeconds: number,
) {
  const chargedSeconds = records.filter((record) => record.state === "settled").reduce((sum, record) => sum + record.chargedSeconds, 0)
  const reservedSeconds = records.filter((record) => record.state === "reserved").reduce((sum, record) => sum + record.reservedSeconds, 0)
  return {
    periodStart,
    ceilingSeconds,
    chargedSeconds,
    reservedSeconds,
    remainingSeconds: Math.max(0, ceilingSeconds - chargedSeconds - reservedSeconds),
  }
}
