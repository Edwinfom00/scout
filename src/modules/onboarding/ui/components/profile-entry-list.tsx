"use client"

import { CircleAlertIcon, FileTextIcon, GripVerticalIcon, SparklesIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRef } from "react"
import { useDrag, useDrop } from "react-dnd"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { FactOrigin } from "@/modules/professional-profile/@types"

export type ProfileEntryRow = {
  key: string
  title: string
  meta: string
  origin: FactOrigin | undefined
  issue: string | null
}

type ProfileEntryListProps = {
  rows: readonly ProfileEntryRow[]
  dragType: string
  icon: React.ReactNode
  emptyText: string
  disabled: boolean
  onOpen: (index: number) => void
  onRemove: (index: number) => void
  onMove: (from: number, to: number) => void
}

type DraggedEntry = { key: string; index: number }

export function ProfileEntryList({
  rows,
  dragType,
  icon,
  emptyText,
  disabled,
  onOpen,
  onRemove,
  onMove,
}: ProfileEntryListProps) {
  if (rows.length === 0) {
    return <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">{emptyText}</p>
  }

  return (
    <ul className="flex flex-col overflow-hidden rounded-md border">
      {rows.map((row, index) => (
        <ProfileEntryItem
          key={row.key}
          row={row}
          index={index}
          count={rows.length}
          dragType={dragType}
          icon={icon}
          disabled={disabled}
          onOpen={onOpen}
          onRemove={onRemove}
          onMove={onMove}
        />
      ))}
    </ul>
  )
}

type ProfileEntryItemProps = Omit<ProfileEntryListProps, "rows" | "emptyText"> & {
  row: ProfileEntryRow
  index: number
  count: number
}

function ProfileEntryItem({
  row,
  index,
  count,
  dragType,
  icon,
  disabled,
  onOpen,
  onRemove,
  onMove,
}: ProfileEntryItemProps) {
  const t = useTranslations("onboarding.profile.list")
  const itemNode = useRef<HTMLLIElement | null>(null)
  const sortable = count > 1 && !disabled

  const [, drop] = useDrop<DraggedEntry>({
    accept: dragType,
    hover(dragged, monitor) {
      const node = itemNode.current
      const pointer = monitor.getClientOffset()
      if (!node || !pointer || dragged.index === index) return
      const bounds = node.getBoundingClientRect()
      const pastMiddle = pointer.y - bounds.top > bounds.height / 2
      if (dragged.index < index && !pastMiddle) return
      if (dragged.index > index && pastMiddle) return
      onMove(dragged.index, index)
      dragged.index = index
    },
  })

  const [{ isDragging }, drag, preview] = useDrag<DraggedEntry, void, { isDragging: boolean }>({
    type: dragType,
    item: () => ({ key: row.key, index }),
    canDrag: sortable,
    isDragging: (monitor) => monitor.getItem()?.key === row.key,
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  })

  const moveWithKeyboard = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const target = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : null
    if (target === null || target < 0 || target >= count) return
    event.preventDefault()
    onMove(index, target)
  }

  return (
    <li
      ref={(node) => {
        itemNode.current = node
        drop(preview(node))
      }}
      className={cn("group relative border-b bg-background last:border-b-0", isDragging && "opacity-40")}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => onOpen(index)}
        className={cn(
          "flex min-h-12 w-full min-w-0 items-center gap-3 py-2 pr-11 pl-9 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 animate-in fade-in-0 slide-in-from-top-1 duration-150",
        )}
      >
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5",
            row.issue && "bg-destructive/10 text-destructive",
          )}
        >
          {row.issue ? <CircleAlertIcon aria-hidden="true" /> : icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-medium">{row.title}</span>
            {row.origin === "ai_assisted" ? (
              <SparklesIcon aria-label={t("aiAssisted")} className="size-3 shrink-0 text-brand" />
            ) : row.origin === "cv_import" ? (
              <FileTextIcon aria-label={t("fromCv")} className="size-3 shrink-0 text-brand" />
            ) : null}
          </span>
          {row.issue ? (
            <span className="line-clamp-2 text-xs text-pretty text-destructive">{row.issue}</span>
          ) : (
            <span className="truncate text-xs text-muted-foreground">{row.meta}</span>
          )}
        </span>
      </button>
      <button
        ref={(node) => {
          drag(node)
        }}
        type="button"
        aria-label={t("reorder", { title: row.title })}
        disabled={!sortable}
        onKeyDown={moveWithKeyboard}
        className="absolute top-1/2 left-1.5 flex h-7 w-6 -translate-y-1/2 cursor-grab items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground [&_svg]:size-3.5"
      >
        <GripVerticalIcon aria-hidden="true" />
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
  )
}
