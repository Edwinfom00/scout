"use client"

import { BookmarkCheckIcon, PlusIcon, SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { SkillOption } from "@/modules/onboarding/hooks/use-skill-search"
import { SkillIcon } from "@/modules/onboarding/ui/components/skill-icon"

export type SkillListItem = { type: "create"; name: string } | { type: "option"; option: SkillOption }

type SkillOptionListProps = {
  id: string
  open: boolean
  items: readonly SkillListItem[]
  activeIndex: number
  loading: boolean
  onHover: (index: number) => void
  onPick: (item: SkillListItem) => void
}

function MarkerIcon({ item }: { item: SkillListItem }) {
  if (item.type === "create") return <PlusIcon aria-hidden="true" className="text-muted-foreground" />
  if (item.option.basis === "stated") return <BookmarkCheckIcon aria-hidden="true" className="text-brand" />
  if (item.option.source === "ai") return <SparklesIcon aria-hidden="true" className="text-brand" />
  return <PlusIcon aria-hidden="true" className="text-muted-foreground" />
}

function OptionIcon({ item }: { item: SkillListItem }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/50 [&_svg]:size-4">
      {item.type === "create" ? (
        <MarkerIcon item={item} />
      ) : (
        <SkillIcon name={item.option.name} kind={item.option.kind} fallback={<MarkerIcon item={item} />} />
      )}
    </span>
  )
}

export function SkillOptionList({ id, open, items, activeIndex, loading, onHover, onPick }: SkillOptionListProps) {
  const t = useTranslations("onboarding.profile.skills.list")

  return (
    <div
      id={id}
      role="listbox"
      aria-label={t("label")}
      hidden={!open}
      className="absolute inset-x-0 top-[calc(100%+4px)] z-40 max-h-72 overflow-y-auto overscroll-contain rounded-md border bg-popover p-1 text-popover-foreground shadow-md animate-in fade-in-0 slide-in-from-top-1 duration-100"
    >
      {items.map((item, index) => {
        const name = item.type === "create" ? item.name : item.option.name
        const reason = item.type === "option" ? item.option.reason : null
        const soft = item.type === "option" && item.option.kind === "soft"
        return (
          <div
            key={`${item.type}:${name}`}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => onHover(index)}
            onClick={() => onPick(item)}
            className={cn(
              "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm",
              index === activeIndex && "bg-accent text-accent-foreground",
            )}
          >
            <OptionIcon item={item} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate">{item.type === "create" ? t("create", { name }) : name}</span>
              {reason ? <span className="truncate text-xs text-muted-foreground">{reason}</span> : null}
            </span>
            {item.type === "option" && item.option.basis === "stated" ? (
              <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground [&_svg]:size-3">
                <BookmarkCheckIcon aria-hidden="true" className="text-brand" />
                {t("inProfile")}
              </span>
            ) : soft ? (
              <span className="shrink-0 text-xs text-muted-foreground">{t("strength")}</span>
            ) : item.type === "option" && item.option.source === "ai" ? (
              <SparklesIcon aria-hidden="true" className="size-3 shrink-0 text-brand" />
            ) : null}
          </div>
        )
      })}
      {loading ? (
        <div className="flex items-center gap-2 px-2 py-2 text-xs text-muted-foreground" aria-hidden="true">
          <Spinner className="size-3" />
          {t("loading")}
        </div>
      ) : null}
    </div>
  )
}
