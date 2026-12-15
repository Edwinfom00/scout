"use client"

import { FileTextIcon, GaugeIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"

type DetailTab = "role" | "match"

const STICKY_TOP_PX = 65

function TabButton({
  tab,
  active,
  panelId,
  onSelect,
  children,
}: {
  tab: DetailTab
  active: boolean
  panelId: string
  onSelect: (tab: DetailTab) => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={panelId}
      onClick={() => onSelect(tab)}
      className={cn(
        "flex h-10 flex-1 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "bg-background text-foreground shadow-sm ring-1 ring-foreground/10" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  )
}

export function OpportunityDetailTabs({
  score,
  hero,
  role,
  match,
}: {
  score: number
  hero: React.ReactNode
  role: React.ReactNode
  match: React.ReactNode
}) {
  const t = useTranslations("matching.detail.tabs")
  const [tab, setTab] = useState<DetailTab>("role")
  const anchorRef = useRef<HTMLDivElement>(null)
  const rolePanelId = useId()
  const matchPanelId = useId()

  const select = (next: DetailTab) => {
    setTab(next)
    const anchor = anchorRef.current
    if (anchor && anchor.getBoundingClientRect().top < STICKY_TOP_PX) anchor.scrollIntoView({ block: "start" })
  }

  return (
    <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        {hero}
        <div ref={anchorRef} className="scroll-mt-16.25 lg:hidden" aria-hidden />
        <div className="sticky top-16.25 z-20 -my-1 bg-background py-1 lg:hidden">
          <div role="tablist" aria-label={t("label")} className="flex gap-1 rounded-md bg-muted p-1">
            <TabButton tab="role" active={tab === "role"} panelId={rolePanelId} onSelect={select}>
              <FileTextIcon className="size-4" aria-hidden />
              {t("role")}
            </TabButton>
            <TabButton tab="match" active={tab === "match"} panelId={matchPanelId} onSelect={select}>
              <GaugeIcon className="size-4" aria-hidden />
              {t("match")}
              <span className="rounded-sm bg-brand/15 px-1.5 text-xs font-semibold text-brand tabular-nums">{score}</span>
            </TabButton>
          </div>
        </div>
        <div id={rolePanelId} role="tabpanel" className={cn("flex min-w-0 flex-col gap-2", tab !== "role" && "max-lg:hidden")}>
          {role}
        </div>
      </div>
      <div id={matchPanelId} role="tabpanel" className={cn("flex min-w-0 flex-col gap-2", tab !== "match" && "max-lg:hidden")}>
        {match}
      </div>
    </div>
  )
}
