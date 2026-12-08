"use client"

import { CircleAlertIcon, SparklesIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type ProfileEntryRow = {
  key: string
  title: string
  meta: string
  aiAssisted: boolean
  invalid: boolean
}

type ProfileEntryListProps = {
  rows: readonly ProfileEntryRow[]
  icon: React.ReactNode
  emptyText: string
  disabled: boolean
  onOpen: (index: number) => void
  onRemove: (index: number) => void
}

export function ProfileEntryList({ rows, icon, emptyText, disabled, onOpen, onRemove }: ProfileEntryListProps) {
  const t = useTranslations("onboarding.profile.list")

  if (rows.length === 0) {
    return <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">{emptyText}</p>
  }

  return (
    <ul className="flex flex-col rounded-md border">
      {rows.map((row, index) => (
        <li key={row.key} className="group relative border-b last:border-b-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onOpen(index)}
            className="flex min-h-12 w-full min-w-0 items-center gap-3 px-3 py-2 pr-11 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 animate-in fade-in-0 slide-in-from-top-1 duration-150"
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5",
                row.invalid && "bg-destructive/10 text-destructive",
              )}
            >
              {row.invalid ? <CircleAlertIcon aria-hidden="true" /> : icon}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm font-medium">{row.title}</span>
                {row.aiAssisted ? (
                  <SparklesIcon aria-label={t("aiAssisted")} className="size-3 shrink-0 text-brand" />
                ) : null}
              </span>
              <span className={cn("truncate text-xs text-muted-foreground", row.invalid && "text-destructive")}>
                {row.invalid ? t("needsAttention") : row.meta}
              </span>
            </span>
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
            aria-label={t("remove", { title: row.title })}
            disabled={disabled}
            onClick={() => onRemove(index)}
          >
            <XIcon />
          </Button>
        </li>
      ))}
    </ul>
  )
}
