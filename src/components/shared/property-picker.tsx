"use client"

import { useState } from "react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export type PickerOption = {
  value: string
  label: string
  icon?: React.ReactNode
}

type PropertyPickerProps = {
  render: React.ReactElement
  children: React.ReactNode
  options: readonly PickerOption[]
  selected: string | null
  onSelect: (value: string) => void
  placeholder: string
  emptyText: string
  disabled?: boolean
  align?: "start" | "center" | "end"
}

export function PropertyPicker({
  render,
  children,
  options,
  selected,
  onSelect,
  placeholder,
  emptyText,
  disabled = false,
  align = "start",
}: PropertyPickerProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger disabled={disabled} render={render}>
        {children}
      </PopoverTrigger>
      <PopoverContent align={align} className="w-60 gap-0 rounded-md p-0">
        <Command className="rounded-md bg-transparent">
          <CommandInput placeholder={placeholder} />
          <CommandList className="max-h-72">
            <CommandEmpty className="py-4 text-xs text-muted-foreground">{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.value}`}
                  data-checked={option.value === selected}
                  onSelect={() => {
                    onSelect(option.value)
                    setOpen(false)
                  }}
                  className="gap-2.5 rounded-md px-2 py-1.5 text-[13px]"
                >
                  {option.icon}
                  <span className="truncate">{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
