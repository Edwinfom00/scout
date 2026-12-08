"use client"

import { useFormatter } from "next-intl"

export function useMonthLabel() {
  const format = useFormatter()
  return (month: string) =>
    month
      ? format.dateTime(new Date(`${month}-01T00:00:00Z`), { month: "short", year: "numeric", timeZone: "UTC" })
      : ""
}

export const BORDERLESS_INPUT_CLASS =
  "rounded-md border-none bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent aria-invalid:ring-0"
