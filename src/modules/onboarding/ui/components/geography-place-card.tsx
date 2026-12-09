"use client"

import { Building2Icon, CrosshairIcon, FlagIcon, LocateFixedIcon, MapIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { GeographyIssue, PlaceKind } from "@/modules/geography/@types"
import { GEOGRAPHY_LIMITS } from "@/modules/geography/constants/target"
import { requiresRadius, type DraftPlace, type LocationRole } from "@/modules/onboarding/hooks/geography-draft"
import { formatCoordinates, useCountryName } from "@/modules/onboarding/ui/components/geography-format"

const KIND_ICONS: Record<PlaceKind, typeof FlagIcon> = {
  country: FlagIcon,
  region: MapIcon,
  city: Building2Icon,
  point: CrosshairIcon,
}

export const PLACE_FIELD_LABEL_CLASS = "text-xs font-medium text-muted-foreground"

export function usePlaceLabel(place: DraftPlace) {
  const t = useTranslations("onboarding.geography")
  const countryName = useCountryName()
  const name = place.kind === "point" && place.name === "" ? t("locations.pinnedArea") : place.name
  const detail =
    place.kind === "point"
      ? formatCoordinates(place.latitude, place.longitude)
      : [t(`search.kinds.${place.kind}`), place.kind !== "country" && place.countryCode ? countryName(place.countryCode) : null]
          .filter(Boolean)
          .join(" · ")
  return { name, detail }
}

type PlaceCardProps = {
  role: LocationRole
  locationId: string
  place: DraftPlace
  selected: boolean
  placeIssue: GeographyIssue | undefined
  disabled: boolean
  summary?: string
  onSelect: () => void
  onRemove: () => void
  onShow: () => void
  children?: React.ReactNode
}

export function PlaceCard({
  role,
  locationId,
  place,
  selected,
  placeIssue,
  disabled,
  summary,
  onSelect,
  onRemove,
  onShow,
  children,
}: PlaceCardProps) {
  const t = useTranslations("onboarding.geography")
  const { name, detail } = usePlaceLabel(place)
  const Icon = KIND_ICONS[place.kind]

  return (
    <li
      data-location-id={locationId}
      className={cn(
        "flex flex-col gap-3 rounded-lg border bg-card/80 p-2.5 transition-[border-color,box-shadow]",
        selected && (role === "exclude" ? "border-red-400/60 ring-2 ring-red-400/20" : "border-brand/60 ring-2 ring-brand/20"),
        placeIssue && "border-destructive",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            role === "exclude" ? "bg-red-500/10 text-red-500" : "bg-brand/10 text-brand",
          )}
        >
          <Icon className="size-4" />
        </span>
        <button
          type="button"
          aria-expanded={children ? selected : undefined}
          onClick={onSelect}
          className="flex min-w-0 flex-1 flex-col rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="truncate text-sm font-medium">{name}</span>
          <span className="truncate text-xs text-muted-foreground">{selected || !summary ? detail : summary}</span>
        </button>
        <div className="-mr-1 flex shrink-0 items-center">
          {place.latitude !== null && place.longitude !== null ? (
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("locations.show", { name })} onClick={onShow}>
              <LocateFixedIcon />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("locations.remove", { name })}
            disabled={disabled}
            onClick={onRemove}
          >
            <XIcon />
          </Button>
        </div>
      </div>
      {placeIssue ? <p className="text-xs text-destructive">{t(`issues.${placeIssue}`)}</p> : null}
      {selected ? children : null}
    </li>
  )
}

function parseRadius(value: string): number | null {
  if (value.trim() === "") return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

type RadiusFieldProps = {
  id: string
  kind: PlaceKind
  radiusKm: number | null
  issue: GeographyIssue | undefined
  disabled: boolean
  onChange: (radiusKm: number | null) => void
}

export function RadiusField({ id, kind, radiusKm, issue, disabled, onChange }: RadiusFieldProps) {
  const t = useTranslations("onboarding.geography")
  const required = requiresRadius(kind)
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={PLACE_FIELD_LABEL_CLASS}>
        {required ? t("locations.radius") : t("locations.radiusOptional")}
      </label>
      <div
        className={cn(
          "flex h-8 items-center rounded-lg border border-input pr-2.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30",
          issue && "border-destructive",
          disabled && "opacity-50",
        )}
      >
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={GEOGRAPHY_LIMITS.radiusKmMin}
          max={GEOGRAPHY_LIMITS.radiusKmMax}
          step={1}
          value={radiusKm ?? ""}
          placeholder={required ? undefined : t("locations.exactCity")}
          aria-invalid={issue ? true : undefined}
          aria-describedby={issue ? `${id}-issue` : undefined}
          disabled={disabled}
          onChange={(event) => onChange(parseRadius(event.target.value))}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm tabular-nums outline-none placeholder:text-muted-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span aria-hidden="true" className="text-xs text-muted-foreground">
          km
        </span>
      </div>
      {issue ? (
        <p id={`${id}-issue`} className="text-xs text-destructive">
          {t(`issues.${issue}`)}
        </p>
      ) : null}
    </div>
  )
}
