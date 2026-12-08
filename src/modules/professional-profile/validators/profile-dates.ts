export const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

export function isMonth(value: string) {
  return MONTH_PATTERN.test(value)
}

export function yearOfMonth(month: string) {
  return Number(month.slice(0, 4))
}

export function monthOf(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

export function monthsBetween(start: string, end: string) {
  const [startYear, startMonth] = start.split("-").map(Number)
  const [endYear, endMonth] = end.split("-").map(Number)
  return (endYear - startYear) * 12 + (endMonth - startMonth)
}
