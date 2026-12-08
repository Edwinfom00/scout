"use client"

import { CornerDownLeftIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

export type SearchDialogItem = {
  value: string
  label: string
  detail?: string
  icon?: React.ReactNode
}

export type SearchDialogGroup = {
  key: string
  heading?: React.ReactNode
  items: readonly SearchDialogItem[]
}

type SearchDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  placeholder: string
  query: string
  onQueryChange: (query: string) => void
  maxLength: number
  groups: readonly SearchDialogGroup[]
  selectedLabel: string
  onSelect: (label: string) => void
  loading?: boolean
  emptyText: string
  freeTextLabel: (query: string) => string
  clearLabel: string
  closeLabel: string
  footer?: React.ReactNode
}

export function SearchDialog({
  open,
  onOpenChange,
  title,
  description,
  placeholder,
  query,
  onQueryChange,
  maxLength,
  groups,
  selectedLabel,
  onSelect,
  loading = false,
  emptyText,
  freeTextLabel,
  clearLabel,
  closeLabel,
  footer,
}: SearchDialogProps) {
  const trimmed = query.replace(/\s+/g, " ").trim()
  const visibleGroups = groups.filter((group) => group.items.length > 0)
  const exactMatch = visibleGroups.some((group) =>
    group.items.some((item) => item.label.toLocaleLowerCase() === trimmed.toLocaleLowerCase()),
  )

  const choose = (label: string) => {
    onSelect(label)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="top-[16%] translate-y-0 gap-0 overflow-hidden rounded-md p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Command shouldFilter={false} className="rounded-md bg-transparent">
          <div className="flex items-center gap-2 border-b pr-2">
            <div className="min-w-0 flex-1 py-1 [&_[data-slot=command-input-wrapper]]:px-2 [&_[data-slot=command-input-wrapper]]:py-1 [&_[data-slot=input-group]]:h-10!">
              <CommandInput
                autoFocus
                placeholder={placeholder}
                value={query}
                maxLength={maxLength}
                onValueChange={onQueryChange}
              />
            </div>
            {loading ? <Spinner className="size-4 text-muted-foreground" /> : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-md text-muted-foreground"
              aria-label={closeLabel}
              onClick={() => onOpenChange(false)}
            >
              <XIcon />
            </Button>
          </div>
          <CommandList className="max-h-[min(24rem,50svh)] p-1">
            <CommandEmpty className="py-8 text-center text-sm text-muted-foreground">{emptyText}</CommandEmpty>
            {trimmed !== "" && !exactMatch ? (
              <CommandGroup>
                <CommandItem value={`free:${trimmed}`} onSelect={() => choose(trimmed)} className="gap-2.5 rounded-md px-2.5 py-2 text-[13px]">
                  <CornerDownLeftIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
                  <span className="truncate">{freeTextLabel(trimmed)}</span>
                </CommandItem>
              </CommandGroup>
            ) : null}
            {visibleGroups.map((group) => (
              <CommandGroup key={group.key} heading={group.heading}>
                {group.items.map((item) => (
                  <CommandItem
                    key={item.value}
                    value={item.value}
                    data-checked={item.label === selectedLabel}
                    onSelect={() => choose(item.label)}
                    className="gap-2.5 rounded-md px-2.5 py-2 text-[13px]"
                  >
                    {item.icon}
                    <span className="flex min-w-0 flex-1 items-baseline gap-2">
                      <span className="truncate font-medium">{item.label}</span>
                      {item.detail ? <span className="truncate text-xs text-muted-foreground">{item.detail}</span> : null}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <div className="flex items-center gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground">
            <span className="mr-auto min-w-0 truncate">{footer}</span>
            {selectedLabel ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 rounded-md text-xs text-muted-foreground"
                onClick={() => choose("")}
              >
                {clearLabel}
              </Button>
            ) : null}
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
