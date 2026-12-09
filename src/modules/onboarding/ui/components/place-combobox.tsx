"use client"

import { useId, useRef, useState } from "react"
import { Building2Icon, FlagIcon, MapIcon, SearchIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { PlaceCandidate, SearchablePlaceKind } from "@/modules/geography/@types"
import { PLACE_DIRECTORY_SEARCH_LIMITS } from "@/modules/geography/constants/target"
import { usePlaceDirectorySearch } from "@/modules/onboarding/hooks/use-place-directory-search"

type PlaceComboboxProps = {
  kinds: readonly SearchablePlaceKind[]
  label: string
  placeholder: string
  onPick: (place: PlaceCandidate) => void
  isPicked?: (place: PlaceCandidate) => boolean
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}

const KIND_ICONS: Record<SearchablePlaceKind, typeof FlagIcon> = {
  country: FlagIcon,
  region: MapIcon,
  city: Building2Icon,
}

export function PlaceCombobox({
  kinds,
  label,
  placeholder,
  onPick,
  isPicked,
  disabled,
  invalid,
  describedBy,
}: PlaceComboboxProps) {
  const t = useTranslations("onboarding.geography.search")
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const search = usePlaceDirectorySearch(kinds)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const places = search.places
  const activeIndex = active < places.length ? active : -1
  const listOpen = open && search.searchable

  const pick = (place: PlaceCandidate) => {
    onPick(place)
    search.reset()
    setActive(-1)
    setOpen(false)
    inputRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (places.length === 0) return
      event.preventDefault()
      setOpen(true)
      const last = places.length - 1
      setActive((current) =>
        event.key === "ArrowDown" ? (current >= last ? 0 : current + 1) : current <= 0 ? last : current - 1,
      )
      return
    }
    if (event.key === "Escape") {
      if (listOpen) {
        event.preventDefault()
        setOpen(false)
        setActive(-1)
      }
      return
    }
    if (event.key === "Enter") {
      event.preventDefault()
      const chosen = places[activeIndex >= 0 ? activeIndex : 0]
      if (chosen) pick(chosen)
    }
  }

  return (
    <div className="relative w-full">
      <label className="sr-only" htmlFor={`${listId}-input`}>
        {label}
      </label>
      <div
        className={cn(
          "flex h-10 items-center gap-2 rounded-lg border px-3 transition-colors focus-within:ring-3",
          "border-input bg-transparent focus-within:border-ring focus-within:ring-ring/50 dark:bg-input/30",
          invalid && "border-destructive",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={listOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          maxLength={PLACE_DIRECTORY_SEARCH_LIMITS.queryMax}
          value={search.query}
          placeholder={placeholder}
          onChange={(event) => {
            search.setQuery(event.target.value)
            setActive(-1)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-sm outline-none",
            "placeholder:text-muted-foreground",
          )}
        />
        {search.loading ? <Spinner className="size-4" /> : null}
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!listOpen}
        className={cn(
          "absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-lg border p-1 shadow-lg",
          "bg-popover text-popover-foreground",
        )}
      >
        {places.map((place, index) => {
          const Icon = KIND_ICONS[place.kind]
          const picked = isPicked?.(place) ?? false
          return (
            <li
              key={place.placeId}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => pick(place)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm",
                index === activeIndex && "bg-muted",
              )}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{place.displayName}</span>
                <span className="block text-xs text-muted-foreground">
                  {t(`kinds.${place.kind}`)}
                  {picked ? ` · ${t("added")}` : ""}
                </span>
              </span>
            </li>
          )
        })}
        {!search.loading && places.length === 0 ? (
          <li role="presentation" className="px-2 py-3 text-center text-sm text-muted-foreground">
            {search.failed ? t("failed") : t("empty")}
          </li>
        ) : null}
      </ul>
    </div>
  )
}
