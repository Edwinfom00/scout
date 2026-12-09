"use client"

import { MapPinIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { GeographyIssues, PhysicalArrangement } from "@/modules/geography/@types"
import { GEOGRAPHY_LIMITS } from "@/modules/geography/constants/target"
import {
  locationIssuesOf,
  supportsRadius,
  type DraftExclude,
  type DraftInclude,
  type LocationRole,
} from "@/modules/onboarding/hooks/geography-draft"
import { DestinationCard } from "@/modules/onboarding/ui/components/geography-destination-card"
import { PlaceCard, RadiusField } from "@/modules/onboarding/ui/components/geography-place-card"

type GeographyLocationListProps = {
  includes: readonly DraftInclude[]
  excludes: readonly DraftExclude[]
  acceptedArrangements: readonly PhysicalArrangement[]
  selectedLocationId: string | null
  issues: GeographyIssues
  disabled: boolean
  onIncludeChange: (id: string, change: Partial<Pick<DraftInclude, "radiusKm" | "priority" | "arrangements">>) => void
  onExcludeChange: (id: string, change: Partial<Pick<DraftExclude, "radiusKm">>) => void
  onSelect: (role: LocationRole, id: string) => void
  onRemove: (role: LocationRole, id: string) => void
  onShow: (role: LocationRole, id: string) => void
  onClear: () => void
}

function CountBadge({ count }: { count: number }) {
  return (
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
      {count}
    </span>
  )
}

export function GeographyLocationList({
  includes,
  excludes,
  acceptedArrangements,
  selectedLocationId,
  issues,
  disabled,
  onIncludeChange,
  onExcludeChange,
  onSelect,
  onRemove,
  onShow,
  onClear,
}: GeographyLocationListProps) {
  const t = useTranslations("onboarding.geography")
  const physical = acceptedArrangements.length > 0
  const includesIssue = issues.includes

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="geography-includes-title" className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <h2 id="geography-includes-title" className="text-sm font-semibold">
            {t("locations.includesTitle")}
          </h2>
          <CountBadge count={includes.length} />
          <span className="sr-only">{t("locations.limit", { limit: GEOGRAPHY_LIMITS.includes })}</span>
          {includes.length + excludes.length > 0 ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              disabled={disabled}
              onClick={onClear}
              className="ml-auto h-auto p-0 text-xs"
            >
              {t("locations.clearAll")}
            </Button>
          ) : null}
        </div>
        {!physical ? (
          <p className="rounded-md border border-dashed p-3 text-sm text-pretty text-muted-foreground">
            {t("locations.remoteOnly")}
          </p>
        ) : includes.length === 0 ? (
          <p className="flex items-start gap-2 rounded-md border border-dashed p-3 text-sm text-pretty text-muted-foreground">
            <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t("locations.includesEmpty")}
          </p>
        ) : null}
        {includesIssue ? <p className="text-sm text-destructive">{t(`issues.${includesIssue}`)}</p> : null}
        {physical && includes.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {includes.map((location, index) => (
              <DestinationCard
                key={location.id}
                location={location}
                index={index}
                acceptedArrangements={acceptedArrangements}
                selected={selectedLocationId === location.id}
                issues={issues}
                disabled={disabled}
                onChange={(change) => onIncludeChange(location.id, change)}
                onSelect={() => onSelect("include", location.id)}
                onRemove={() => onRemove("include", location.id)}
                onShow={() => onShow("include", location.id)}
              />
            ))}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="geography-excludes-title" className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <h2 id="geography-excludes-title" className="text-sm font-semibold">
            {t("locations.excludesTitle")}
          </h2>
          <CountBadge count={excludes.length} />
        </div>
        {excludes.length === 0 ? (
          <p className="text-sm text-pretty text-muted-foreground">{t("locations.excludesEmpty")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {excludes.map((location, index) => {
              const fieldIssues = locationIssuesOf(issues, "exclude", index)
              return (
                <PlaceCard
                  key={location.id}
                  role="exclude"
                  locationId={location.id}
                  place={location.place}
                  selected={selectedLocationId === location.id}
                  placeIssue={fieldIssues.place ?? fieldIssues.id}
                  disabled={disabled}
                  summary={location.radiusKm !== null ? `${location.radiusKm} km` : undefined}
                  onSelect={() => onSelect("exclude", location.id)}
                  onRemove={() => onRemove("exclude", location.id)}
                  onShow={() => onShow("exclude", location.id)}
                >
                  {supportsRadius(location.place.kind) ? (
                    <RadiusField
                      id={`avoid-${location.id}-radius`}
                      kind={location.place.kind}
                      radiusKm={location.radiusKm}
                      issue={fieldIssues.radiusKm}
                      disabled={disabled}
                      onChange={(radiusKm) => onExcludeChange(location.id, { radiusKm })}
                    />
                  ) : null}
                </PlaceCard>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
