"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  EarthIcon,
  HistoryIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { PlaceCandidate, SearchablePlaceKind } from "@/modules/geography/@types"
import { GEOGRAPHY_LIMITS, SEARCHABLE_PLACE_KINDS } from "@/modules/geography/constants/target"
import type { GeographyMapMode, GeographySection, OnboardingOverview } from "@/modules/onboarding/@types"
import { GEOGRAPHY_MAP_MODES } from "@/modules/onboarding/constants/geography"
import {
  acceptedPhysicalArrangements,
  addLocation,
  hasPlace,
  removeLocation,
  toggleCountry,
  updateExclude,
  updateInclude,
  type DraftPlace,
  type GeographyDraftValues,
  type LocationRole,
} from "@/modules/onboarding/hooks/geography-draft"
import { useGeographicTarget } from "@/modules/onboarding/hooks/use-geographic-target"
import { useReducedMotion } from "@/modules/onboarding/hooks/use-reduced-motion"
import { useMapPalette } from "@/modules/onboarding/hooks/use-map-palette"
import { useCountryName } from "@/modules/onboarding/ui/components/geography-format"
import { GeographyLocationList } from "@/modules/onboarding/ui/components/geography-location-list"
import { GeographyMap, type MapFocus, type MapSidePanels } from "@/modules/onboarding/ui/components/geography-map"
import {
  RelocationSection,
  SponsorshipSection,
  WorkArrangementSection,
} from "@/modules/onboarding/ui/components/geography-preferences"
import {
  GeographySectionNav,
  geographySectionPanelId,
  geographySectionTabId,
} from "@/modules/onboarding/ui/components/geography-section-nav"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { PlaceCombobox } from "@/modules/onboarding/ui/components/place-combobox"

type GeographyStageProps = Pick<OnboardingOverview, "geography" | "persona"> & {
  onCancel?: () => void
  onConfirmed?: () => void
}

const SEARCH_KINDS: Record<GeographyMapMode, readonly SearchablePlaceKind[]> = {
  include: SEARCHABLE_PLACE_KINDS,
  remote: ["country"],
  exclude: SEARCHABLE_PLACE_KINDS,
}

const PANEL_CLASS =
  "flex flex-col gap-5 rounded-2xl border bg-card/60 p-4 shadow-xs backdrop-blur-md sm:p-5 xl:absolute xl:z-20 xl:max-h-[calc(100%-2rem)] xl:overflow-y-auto xl:border-border/70 xl:bg-background/90 xl:shadow-xl xl:backdrop-blur-xl xl:dark:border-white/10 xl:dark:bg-background/35 xl:dark:shadow-2xl"

const SEGMENT_GROUP_CLASS = "flex w-full rounded-lg border bg-background/90 p-0.5 shadow-md backdrop-blur-md sm:w-auto"

const SEGMENT_CLASS =
  "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium sm:flex-none text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"

const SEGMENT_ACTIVE_CLASS = "bg-muted text-foreground"

const PANEL_TOGGLE_CLASS =
  "hidden border-border/70 bg-background/90 shadow-lg backdrop-blur-xl hover:bg-background dark:border-white/10 dark:bg-background/35 dark:hover:bg-background/60 xl:inline-flex"

const OVERLAY_INSETS = {
  left: { open: "xl:left-[20rem] 2xl:left-[22rem]", closed: "xl:left-16" },
  right: { open: "xl:right-[22rem] 2xl:right-[25rem]", closed: "xl:right-16" },
}

function toDraftPlace(candidate: PlaceCandidate): DraftPlace {
  return {
    placeId: candidate.placeId,
    kind: candidate.kind,
    name: candidate.kind === "country" ? candidate.displayName : candidate.name,
    countryCode: candidate.countryCode,
    latitude: candidate.latitude,
    longitude: candidate.longitude,
  }
}

function locationById(values: GeographyDraftValues, role: LocationRole, id: string) {
  return (role === "include" ? values.includes : values.excludes).find((location) => location.id === id) ?? null
}

export function GeographyStage({ geography, persona, onCancel, onConfirmed }: GeographyStageProps) {
  const t = useTranslations("onboarding")
  const tg = useTranslations("onboarding.geography")
  const format = useFormatter()
  const countryName = useCountryName()
  const palette = useMapPalette()
  const reducedMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const target = useGeographicTarget({ stage: geography, onConfirmed })
  const { values, update, issues } = target
  const [section, setSection] = useState<GeographySection>("targets")
  const [mode, setMode] = useState<GeographyMapMode>("include")
  const [focus, setFocus] = useState<MapFocus | null>(null)
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const [sidePanels, setSidePanels] = useState<MapSidePanels>({ left: true, right: true })
  const overlayInset = cn(
    sidePanels.left ? OVERLAY_INSETS.left.open : OVERLAY_INSETS.left.closed,
    sidePanels.right ? OVERLAY_INSETS.right.open : OVERLAY_INSETS.right.closed,
  )
  const togglePanel = (side: keyof MapSidePanels) =>
    setSidePanels((current) => ({ ...current, [side]: !current[side] }))
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const accentStyle = personaAccentStyle(persona.catalog, persona.current?.accentColorKey)
  const accepted = acceptedPhysicalArrangements(values)
  const issueCount = Object.keys(issues).length
  const disabled = target.isPending
  const sectionProps = { values, issues, disabled, update }
  const modeCounts: Record<GeographyMapMode, number> = {
    include: values.includes.length,
    remote: values.remoteCountries.length,
    exclude: values.excludes.length,
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  const focusOn = (latitude: number | null, longitude: number | null, kind: MapFocus["kind"]) => {
    if (latitude === null || longitude === null) return
    setFocus((previous) => ({ key: (previous?.key ?? 0) + 1, latitude, longitude, kind }))
  }

  const labelOf = (place: DraftPlace) => place.name || tg("locations.pinnedArea")

  const addPlace = (role: LocationRole, place: DraftPlace) => {
    const limit = role === "include" ? GEOGRAPHY_LIMITS.includes : GEOGRAPHY_LIMITS.excludes
    const count = role === "include" ? values.includes.length : values.excludes.length
    if (hasPlace(values, role, place.placeId)) {
      setAnnouncement(tg("announce.alreadyAdded", { name: labelOf(place) }))
      return
    }
    if (count >= limit) {
      setAnnouncement(tg("announce.limit", { limit }))
      return
    }
    const id = crypto.randomUUID()
    update((previous) => addLocation(previous, role, place, id))
    setSelectedLocationId(id)
    setSection("targets")
    setAnnouncement(tg(role === "include" ? "announce.included" : "announce.excluded", { name: labelOf(place) }))
  }

  const toggleRemoteCountry = (code: string) => {
    const removing = values.remoteCountries.includes(code)
    update((previous) => ({
      ...previous,
      workArrangements: previous.workArrangements.includes("remote")
        ? previous.workArrangements
        : [...previous.workArrangements, "remote"],
      remoteCountries: toggleCountry(previous.remoteCountries, code, GEOGRAPHY_LIMITS.remoteCountries),
    }))
    setSection("arrangement")
    setAnnouncement(tg(removing ? "announce.remoteRemoved" : "announce.remoteAdded", { name: countryName(code) }))
  }

  const pickCountry = (code: string) => {
    if (mode === "remote") {
      toggleRemoteCountry(code)
      return
    }
    const existing = (mode === "include" ? values.includes : values.excludes).find(
      (location) => location.place.placeId === `country:${code}`,
    )
    if (existing) {
      update((previous) => removeLocation(previous, mode, existing.id))
      setAnnouncement(tg("announce.removed", { name: existing.place.name }))
      return
    }
    addPlace(mode, {
      placeId: `country:${code}`,
      kind: "country",
      name: countryName(code),
      countryCode: code,
      latitude: null,
      longitude: null,
    })
  }

  const pickCandidate = (candidate: PlaceCandidate) => {
    focusOn(candidate.latitude, candidate.longitude, candidate.kind)
    if (mode === "remote") {
      if (candidate.countryCode) toggleRemoteCountry(candidate.countryCode)
      return
    }
    addPlace(mode, toDraftPlace(candidate))
  }

  const selectLocation = (role: LocationRole, id: string) => {
    const location = locationById(values, role, id)
    setSection("targets")
    setSelectedLocationId((current) => (current === id ? null : id))
    if (location) {
      focusOn(location.place.latitude, location.place.longitude, location.place.kind)
      setAnnouncement(labelOf(location.place))
    }
  }

  const showLocation = (role: LocationRole, id: string) => {
    const location = locationById(values, role, id)
    if (!location) return
    setSelectedLocationId(id)
    focusOn(location.place.latitude, location.place.longitude, location.place.kind)
  }

  const removePlace = (role: LocationRole, id: string) => {
    const location = locationById(values, role, id)
    update((previous) => removeLocation(previous, role, id))
    if (location) setAnnouncement(tg("announce.removed", { name: labelOf(location.place) }))
  }

  const clearPlaces = () => {
    update((previous) => ({ ...previous, includes: [], excludes: [] }))
    setSelectedLocationId(null)
    setAnnouncement(tg("announce.cleared"))
  }

  const formError =
    target.formError === "invalid_input"
      ? tg("errors.invalid_input", { count: issueCount })
      : target.formError
        ? tg(`errors.${target.formError}`)
        : null

  const searchField = (
    <PlaceCombobox
      key={mode}
      kinds={SEARCH_KINDS[mode]}
      label={tg(`search.label.${mode}`)}
      placeholder={tg(`search.placeholder.${mode}`)}
      disabled={disabled}
      isPicked={(candidate) =>
        mode === "remote"
          ? candidate.countryCode !== null && values.remoteCountries.includes(candidate.countryCode)
          : hasPlace(values, mode, candidate.placeId)
      }
      onPick={pickCandidate}
    />
  )

  return (
    <div
      ref={containerRef}
      data-immersive-stage=""
      style={accentStyle}
      className={cn(
        PERSONA_ACCENT_CLASS,
        "flex flex-col gap-6 xl:relative xl:block xl:h-[calc(100svh-3.5rem)] xl:overflow-hidden",
      )}
    >
      <div className="grid gap-6 xl:block">
        {sidePanels.left ? null : (
          <Button
            type="button"
            size="icon"
            variant="outline"
            className={cn(PANEL_TOGGLE_CLASS, "absolute top-4 left-4 z-20")}
            aria-label={tg("map.showMenu")}
            title={tg("map.showMenu")}
            onClick={() => togglePanel("left")}
          >
            <PanelLeftOpenIcon />
          </Button>
        )}
        <aside className={cn(PANEL_CLASS, "xl:top-4 xl:left-4 xl:w-72 2xl:w-80", !sidePanels.left && "xl:hidden")}>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="absolute top-3 right-3 hidden text-muted-foreground xl:inline-flex"
            aria-label={tg("map.hideMenu")}
            title={tg("map.hideMenu")}
            onClick={() => togglePanel("left")}
          >
            <PanelLeftCloseIcon />
          </Button>
          {onCancel ? (
            <Button type="button" variant="ghost" size="sm" className="-ml-2 self-start text-muted-foreground" onClick={onCancel}>
              <ArrowLeftIcon data-icon="inline-start" />
              {tg("back")}
            </Button>
          ) : null}

          {target.restoredAt ? (
            <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-muted/30 p-3 text-sm">
              <HistoryIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 text-pretty">
                {tg("draftRestored", { date: format.dateTime(target.restoredAt, { dateStyle: "medium", timeStyle: "short" }) })}
              </span>
              <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={target.discardDraft}>
                {tg("discardDraft")}
              </Button>
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
              {t("shell.stepNumber", { number: "06" })} · {t("stages.geography")}
            </p>
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <EarthIcon className="size-5" />
              </span>
              <h1 tabIndex={-1} className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance outline-none">
                {tg("title")}
              </h1>
            </div>
            <p className="text-sm text-pretty text-muted-foreground">{tg("description", { name: agentName })}</p>
          </div>

          <GeographySectionNav active={section} values={values} issues={issues} onChange={setSection} />

          <div className="flex flex-col gap-3 border-t pt-4">
            <FormMessage message={formError} />
            <p className="text-xs text-pretty text-muted-foreground">
              {tg("summary", {
                includes: values.includes.length,
                excludes: values.excludes.length,
                remote: values.workArrangements.includes("remote") ? values.remoteCountries.length : 0,
              })}
            </p>
            <Button type="button" size="lg" disabled={disabled} onClick={target.confirm} className="h-10 w-full">
              {disabled ? tg("saving") : target.current ? tg("saveChanges") : tg("save")}
              {disabled ? null : <ArrowRightIcon data-icon="inline-end" />}
            </Button>
            {target.current ? (
              <p className="text-center text-xs text-muted-foreground">
                {tg("savedVersion", {
                  version: target.current.version,
                  date: format.dateTime(target.current.confirmedAt, { dateStyle: "medium", timeStyle: "short" }),
                })}
              </p>
            ) : null}
          </div>
        </aside>

        <section
          aria-labelledby="geography-map-title"
          className="relative flex flex-col gap-2 xl:absolute xl:inset-0"
        >
          <h2 id="geography-map-title" className="sr-only">
            {tg("map.title")}
          </h2>
          <GeographyMap
            values={values}
            focus={focus}
            reducedMotion={reducedMotion}
            selectedLocationId={selectedLocationId}
            countryName={countryName}
            className="h-[24rem] sm:h-[30rem] xl:absolute xl:inset-0 xl:mx-0 xl:h-full xl:rounded-none xl:border-0 xl:shadow-none"
            onCountryPick={pickCountry}
            sidePanels={sidePanels}
            controlsClassName={sidePanels.right ? "xl:right-[22rem] 2xl:right-[25rem]" : undefined}
          />
          <div className={cn("pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-2 p-3 sm:p-4 xl:px-0", overlayInset)}>
            <div role="radiogroup" aria-label={tg("modes.label")} className={cn(SEGMENT_GROUP_CLASS, "pointer-events-auto")}>
              {GEOGRAPHY_MAP_MODES.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={mode === option}
                  onClick={() => setMode(option)}
                  className={cn(SEGMENT_CLASS, mode === option && SEGMENT_ACTIVE_CLASS)}
                >
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: palette[option] }} />
                  {tg(`modes.${option}`)}
                  <span className="rounded-sm bg-foreground/10 px-1 font-mono text-[10px] tabular-nums">
                    {modeCounts[option]}
                  </span>
                </button>
              ))}
            </div>
            <div className="pointer-events-auto w-full max-w-md rounded-lg bg-background/95 shadow-lg backdrop-blur-md">
              {searchField}
            </div>
          </div>
          <div className={cn("flex justify-center px-4 xl:pointer-events-none xl:absolute xl:bottom-4 xl:z-10 xl:px-0", overlayInset)}>
            <p className="text-center text-xs text-pretty text-muted-foreground xl:rounded-full xl:border xl:bg-background/85 xl:px-3 xl:py-1.5 xl:shadow-md xl:backdrop-blur-md">
              {tg(`hints.${mode}`)}
            </p>
          </div>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </section>

        {sidePanels.right ? null : (
          <Button
            type="button"
            size="icon"
            variant="outline"
            className={cn(PANEL_TOGGLE_CLASS, "absolute top-4 right-4 z-20")}
            aria-label={tg("map.showDetails")}
            title={tg("map.showDetails")}
            onClick={() => togglePanel("right")}
          >
            <PanelRightOpenIcon />
          </Button>
        )}
        <div
          id={geographySectionPanelId(section)}
          role="tabpanel"
          aria-labelledby={geographySectionTabId(section)}
          className={cn(PANEL_CLASS, "xl:top-4 xl:right-4 xl:w-80 xl:pt-12 2xl:w-[23rem]", !sidePanels.right && "xl:hidden")}
        >
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="absolute top-3 right-3 z-10 hidden text-muted-foreground xl:inline-flex"
            aria-label={tg("map.hideDetails")}
            title={tg("map.hideDetails")}
            onClick={() => togglePanel("right")}
          >
            <PanelRightCloseIcon />
          </Button>
          {section === "targets" ? (
            <>
              <GeographyLocationList
                includes={values.includes}
                excludes={values.excludes}
                acceptedArrangements={accepted}
                selectedLocationId={selectedLocationId}
                issues={issues}
                disabled={disabled}
                onIncludeChange={(id, change) => update((previous) => updateInclude(previous, id, change))}
                onExcludeChange={(id, change) => update((previous) => updateExclude(previous, id, change))}
                onSelect={selectLocation}
                onRemove={removePlace}
                onShow={showLocation}
                onClear={clearPlaces}
              />
            </>
          ) : null}
          {section === "arrangement" ? <WorkArrangementSection {...sectionProps} /> : null}
          {section === "mobility" ? <RelocationSection {...sectionProps} /> : null}
          {section === "sponsorship" ? <SponsorshipSection {...sectionProps} /> : null}
        </div>
      </div>
    </div>
  )
}
