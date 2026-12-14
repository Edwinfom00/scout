"use client"

import { useFormatter } from "next-intl"

export function useMonthLabel() {
  const format = useFormatter()
  return (month: string) =>
    month
      ? format.dateTime(new Date(`${month}-01T00:00:00Z`), { month: "short", year: "numeric", timeZone: "UTC" })
      : ""
}

export { ENTRY_DIALOG_INPUT_CLASS as BORDERLESS_INPUT_CLASS } from "@/components/shared/entry-dialog"
