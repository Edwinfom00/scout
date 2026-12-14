"use client"

import { useState } from "react"
import { ArrowRightIcon, PencilIcon, PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type SettingsSectionProps = {
  id: string
  title: string
  caption?: string
  onEdit?: () => void
  onAdd?: () => void
  className?: string
  children: React.ReactNode
}

export function SettingsSection({ id, title, caption, onEdit, onAdd, className, children }: SettingsSectionProps) {
  const t = useTranslations("settings")
  const headingId = `settings-section-${id}`

  return (
    <section aria-labelledby={headingId} className={cn("rounded-md bg-card ring-1 ring-foreground/10", className)}>
      <div className="flex items-start gap-2 px-5 pt-5 sm:px-6">
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="text-lg leading-tight font-semibold text-foreground">
            {title}
          </h2>
          {caption ? <p className="mt-0.5 text-xs text-muted-foreground">{caption}</p> : null}
        </div>
        {onAdd ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mt-1.5 rounded-full"
            aria-label={t("addTo", { section: title })}
            aria-haspopup="dialog"
            onClick={onAdd}
          >
            <PlusIcon />
          </Button>
        ) : null}
        {onEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mt-1.5 rounded-full"
            aria-label={t("editSection", { section: title })}
            aria-haspopup="dialog"
            onClick={onEdit}
          >
            <PencilIcon />
          </Button>
        ) : null}
      </div>
      <div className="px-5 pt-3 pb-5 sm:px-6">{children}</div>
    </section>
  )
}

type CollapsibleListProps<T> = {
  items: readonly T[]
  visible: number
  render: (item: T, index: number) => React.ReactNode
  className?: string
}

export function CollapsibleList<T>({ items, visible, render, className }: CollapsibleListProps<T>) {
  const t = useTranslations("settings")
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? items : items.slice(0, visible)
  const hidden = items.length - visible

  return (
    <>
      <ul className={cn("flex flex-col divide-y", className)}>{shown.map(render)}</ul>
      {hidden > 0 ? (
        <div className="-mx-5 -mb-5 mt-3 border-t sm:-mx-6">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-b-md py-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {expanded ? t("showLess") : t("showAll", { count: items.length })}
            <ArrowRightIcon className={cn("size-4 transition-transform", expanded && "-rotate-90")} aria-hidden />
          </button>
        </div>
      ) : null}
    </>
  )
}

export function EmptyLine({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

export function Chip({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "brand" | "muted" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3.5",
        tone === "brand" && "border-brand/30 bg-brand/10 text-brand",
        tone === "muted" && "bg-muted text-muted-foreground",
        tone === "default" && "bg-background text-foreground",
      )}
    >
      {children}
    </span>
  )
}

export function EntityTile({ label }: { label: string }) {
  return (
    <span
      aria-hidden
      className="flex size-12 shrink-0 items-center justify-center rounded-md bg-brand/10 text-base font-semibold text-brand uppercase"
    >
      {label.trim().charAt(0) || "·"}
    </span>
  )
}

const PRIORITY_ORDER = ["primary", "preferred", "acceptable"] as const

export function byPriority<T extends { priority: (typeof PRIORITY_ORDER)[number] }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority))
}
