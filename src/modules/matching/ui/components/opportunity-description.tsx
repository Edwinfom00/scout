"use client"

import { ChevronDownIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useId, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { type DescriptionBlock, descriptionBlocksOf } from "@/modules/matching/hooks/description-blocks"

const COLLAPSE_AFTER_CHARACTERS = 1_200

function DescriptionBlockView({ block }: { block: DescriptionBlock }) {
  if (block.kind === "heading") {
    return <h4 className="pt-2 text-sm font-semibold text-foreground first:pt-0">{block.text}</h4>
  }
  if (block.kind === "list") {
    return (
      <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
        {block.items.map((item, index) => (
          <li key={`${index}-${item}`} className="pl-1">
            {item}
          </li>
        ))}
      </ul>
    )
  }
  return <p>{block.text}</p>
}

export function OpportunityDescription({ description }: { description: string }) {
  const t = useTranslations("matching.detail")
  const contentId = useId()
  const blocks = useMemo(() => descriptionBlocksOf(description), [description])
  const collapsible = description.length > COLLAPSE_AFTER_CHARACTERS
  const [expanded, setExpanded] = useState(false)
  const collapsed = collapsible && !expanded

  return (
    <div className="flex flex-col gap-2">
      <div
        id={contentId}
        className={cn(
          "flex flex-col gap-3 text-sm leading-relaxed wrap-break-word text-foreground",
          collapsed && "max-h-80 overflow-hidden mask-b-from-60% mask-b-to-100%",
        )}
      >
        {blocks.map((block, index) => (
          <DescriptionBlockView key={index} block={block} />
        ))}
      </div>
      {collapsible ? (
        <Button
          variant="ghost"
          className="h-10 w-fit rounded-md"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t("descriptionLess") : t("descriptionMore")}
          <ChevronDownIcon data-icon="inline-end" aria-hidden className={cn("transition-transform", expanded && "rotate-180")} />
        </Button>
      ) : null}
    </div>
  )
}
