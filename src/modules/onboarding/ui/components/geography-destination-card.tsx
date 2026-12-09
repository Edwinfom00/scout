"use client"

import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { GeographyIssues, PhysicalArrangement } from "@/modules/geography/@types"
import { LOCATION_PRIORITIES } from "@/modules/geography/constants/target"
import {
  locationIssuesOf,
  supportsRadius,
  toggleValue,
  type DraftInclude,
} from "@/modules/onboarding/hooks/geography-draft"
import {
  PLACE_FIELD_LABEL_CLASS,
  PlaceCard,
  RadiusField,
  usePlaceLabel,
} from "@/modules/onboarding/ui/components/geography-place-card"

const SEGMENT_CLASS =
  "flex h-7 min-w-0 flex-1 items-center justify-center rounded-md px-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"

const SEGMENT_ACTIVE_CLASS = "bg-background text-foreground shadow-xs"

type DestinationCardProps = {
  location: DraftInclude
  index: number
  acceptedArrangements: readonly PhysicalArrangement[]
  selected: boolean
  issues: GeographyIssues
  disabled: boolean
  onChange: (change: Partial<Pick<DraftInclude, "radiusKm" | "priority" | "arrangements">>) => void
  onSelect: () => void
  onRemove: () => void
  onShow: () => void
}

export function DestinationCard({
  location,
  index,
  acceptedArrangements,
  selected,
  issues,
  disabled,
  onChange,
  onSelect,
  onRemove,
  onShow,
}: DestinationCardProps) {
  const t = useTranslations("onboarding.geography")
  const { name } = usePlaceLabel(location.place)
  const fieldIssues = locationIssuesOf(issues, "include", index)
  const idPrefix = `destination-${location.id}`
  const hasRadius = supportsRadius(location.place.kind)
  const showArrangements = acceptedArrangements.length > 1
  const activeArrangements = location.arrangements.filter((item) => acceptedArrangements.includes(item))
  const summary = [
    t(`priorities.${location.priority}`),
    activeArrangements.map((arrangement) => t(`arrangements.${arrangement}`)).join(", "),
    hasRadius && location.radiusKm !== null ? `${location.radiusKm} km` : null,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <PlaceCard
      role="include"
      locationId={location.id}
      place={location.place}
      selected={selected}
      placeIssue={fieldIssues.place ?? fieldIssues.id}
      disabled={disabled}
      summary={summary}
      onSelect={onSelect}
      onRemove={onRemove}
      onShow={onShow}
    >
      <div className="flex flex-col gap-1.5">
        <span id={`${idPrefix}-priority`} className={PLACE_FIELD_LABEL_CLASS}>
          {t("locations.priority")}
        </span>
        <div
          role="radiogroup"
          aria-labelledby={`${idPrefix}-priority`}
          className="flex rounded-lg border bg-muted/40 p-0.5"
        >
          {LOCATION_PRIORITIES.map((priority) => (
            <button
              key={priority}
              type="button"
              role="radio"
              aria-checked={location.priority === priority}
              disabled={disabled}
              onClick={() => onChange({ priority })}
              className={cn(SEGMENT_CLASS, location.priority === priority && SEGMENT_ACTIVE_CLASS)}
            >
              {t(`priorities.${priority}`)}
            </button>
          ))}
        </div>
      </div>

      {hasRadius || showArrangements ? (
        <div className={cn("grid items-start gap-3", hasRadius && showArrangements && "grid-cols-2")}>
          {hasRadius ? (
            <RadiusField
              id={`${idPrefix}-radius`}
              kind={location.place.kind}
              radiusKm={location.radiusKm}
              issue={fieldIssues.radiusKm}
              disabled={disabled}
              onChange={(radiusKm) => onChange({ radiusKm })}
            />
          ) : null}
          {showArrangements ? (
            <div className="flex min-w-0 flex-col gap-1.5">
              <span id={`${idPrefix}-arrangements`} className={PLACE_FIELD_LABEL_CLASS}>
                {t("locations.arrangementsLabel")}
              </span>
              <div
                role="group"
                aria-labelledby={`${idPrefix}-arrangements`}
                aria-label={t("locations.arrangements", { name })}
                className="flex rounded-lg border bg-muted/40 p-0.5"
              >
                {acceptedArrangements.map((arrangement) => {
                  const pressed = activeArrangements.includes(arrangement)
                  return (
                    <button
                      key={arrangement}
                      type="button"
                      aria-pressed={pressed}
                      disabled={disabled || (pressed && activeArrangements.length === 1)}
                      onClick={() => onChange({ arrangements: toggleValue(location.arrangements, arrangement) })}
                      className={cn(SEGMENT_CLASS, pressed && SEGMENT_ACTIVE_CLASS, "disabled:opacity-100")}
                    >
                      {t(`arrangements.${arrangement}`)}
                    </button>
                  )
                })}
              </div>
              {fieldIssues.arrangements ? (
                <p className="text-xs text-destructive">{t(`issues.${fieldIssues.arrangements}`)}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </PlaceCard>
  )
}
