"use client"

import { useMemo, useState } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useLocale } from "next-intl"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type MonthPickerAction = {
  label: string
  icon?: React.ReactNode
  onSelect: () => void
}

type MonthPickerProps = {
  value: string
  onChange: (value: string) => void
  render: React.ReactElement
  children: React.ReactNode
  earliestYear: number
  latestMonth: string
  previousYearLabel: string
  nextYearLabel: string
  actions?: readonly MonthPickerAction[]
  disabled?: boolean
  align?: "start" | "center" | "end"
}

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"))

export function MonthPicker({
  value,
  onChange,
  render,
  children,
  earliestYear,
  latestMonth,
  previousYearLabel,
  nextYearLabel,
  actions = [],
  disabled,
  align = "start",
}: MonthPickerProps) {
  const locale = useLocale()
  const latestYear = Number(latestMonth.slice(0, 4))
  const selectedYear = value ? Number(value.slice(0, 4)) : null
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(selectedYear ?? latestYear)

  const monthNames = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" })
    return MONTHS.map((month) => format.format(new Date(Date.UTC(2000, Number(month) - 1, 1))))
  }, [locale])

  const changeOpen = (next: boolean) => {
    if (next) setYear(selectedYear ?? latestYear)
    setOpen(next)
  }

  const select = (month: string) => {
    onChange(`${year}-${month}`)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger disabled={disabled} render={render}>
        {children}
      </PopoverTrigger>
      <PopoverContent align={align} className="w-64 gap-2 rounded-md p-2">
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-md"
            aria-label={previousYearLabel}
            disabled={year <= earliestYear}
            onClick={() => setYear((current) => current - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <span aria-live="polite" className="text-sm font-medium tabular-nums">
            {year}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-md"
            aria-label={nextYearLabel}
            disabled={year >= latestYear}
            onClick={() => setYear((current) => current + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
        <div role="grid" className="grid grid-cols-3 gap-1">
          {MONTHS.map((month, index) => {
            const key = `${year}-${month}`
            const isSelected = key === value
            return (
              <button
                key={month}
                type="button"
                role="gridcell"
                aria-selected={isSelected}
                disabled={key > latestMonth}
                onClick={() => select(month)}
                className={cn(
                  "h-8 rounded-md text-[13px] outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40",
                  isSelected && "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                {monthNames[index]}
              </button>
            )
          })}
        </div>
        {actions.length > 0 ? (
          <div className="flex flex-col border-t pt-1">
            {actions.map((action) => (
              <Button
                key={action.label}
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start rounded-md text-muted-foreground"
                onClick={() => {
                  action.onSelect()
                  setOpen(false)
                }}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
