"use client"

import { ChevronDownIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { OpportunityFeedFilters } from "@/modules/matching/@types"
import { FEED_SORTS } from "@/modules/matching/constants/feed"

type FeedSort = OpportunityFeedFilters["sort"]

type FeedSortMenuProps = {
  value: FeedSort
  disabled: boolean
  onChange: (sort: FeedSort) => void
}

function isFeedSort(value: unknown): value is FeedSort {
  return (FEED_SORTS as readonly unknown[]).includes(value)
}

export function FeedSortMenu({ value, disabled, onChange }: FeedSortMenuProps) {
  const t = useTranslations("matching.filters")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={t("sortLabel", { sort: t(`sorts.${value}`) })}
        className="group/sort flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
      >
        <span className="max-sm:hidden">{t("sort")}</span>
        <span className="font-semibold text-foreground">{t(`sorts.${value}`)}</span>
        <ChevronDownIcon
          className="size-3.5 transition-transform group-data-popup-open/sort:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-md shadow-none">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("sortHeading")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={value}
            onValueChange={(next) => {
              if (isFeedSort(next) && next !== value) onChange(next)
            }}
          >
            {FEED_SORTS.map((sort) => (
              <DropdownMenuRadioItem key={sort} value={sort} className="cursor-pointer py-1.5">
                {t(`sorts.${sort}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
