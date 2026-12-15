"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import { EXCERPT_EXPAND_THRESHOLD } from "@/modules/matching/constants/feed"

export function ExpandableText({ text, className }: { text: string; className?: string }) {
  const t = useTranslations("matching.card")
  const [expanded, setExpanded] = useState(false)
  const expandable = text.length > EXCERPT_EXPAND_THRESHOLD

  return (
    <p className={cn("text-sm text-foreground", className)}>
      <span className={cn(!expanded && expandable && "line-clamp-3")}>{text}</span>
      {expandable ? (
        <button
          type="button"
          aria-expanded={expanded}
          className="rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-brand hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t("less") : t("more")}
        </button>
      ) : null}
    </p>
  )
}
