"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CrosshairIcon, EarthIcon, FlagIcon, HistoryIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { PlaceCandidate, SearchablePlaceKind } from "@/modules/geography/@types"
import { GEOGRAPHY_LIMITS, SEARCHABLE_PLACE_KINDS } from "@/modules/geography/constants/target"
import type {
  GeographyMapMode,
  GeographyPickTool,
  GeographySection,
  OnboardingOverview,
} from "@/modules/onboarding/@types"
import { GEOGRAPHY_MAP_MODES, GEOGRAPHY_PICK_TOOLS, GLOBE_COLORS } from "@/modules/onboarding/constants/geography"
import {
  acceptedPhysicalArrangements,
  addLocation,
  hasPlace,
  pointPlaceId,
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
import { useCountryName } from "@/modules/onboarding/ui/components/geography-format"
import { GeographyGlobe, type GlobeCity, type GlobeFocus } from "@/modules/onboarding/ui/components/geography-globe"
import { GeographyLocationList } from "@/modules/onboarding/ui/components/geography-location-list"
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

type GlobeHintKey = "remote" | `${Exclude<GeographyMapMode, "remote">}_${GeographyPickTool}`

const SEARCH_KINDS: Record<GeographyMapMode, readonly SearchablePlaceKind[]> = {
  include: SEARCHABLE_PLACE_KINDS,
  remote: ["country"],
  exclude: SEARCHABLE_PLACE_KINDS,
}

const MODE_SWATCHES: Record<GeographyMapMode, string> = {
  include: GLOBE_COLORS.include,
  remote: GLOBE_COLORS.remote,
  exclude: GLOBE_COLORS.exclude,
}

const PANEL_CLASS = "flex flex-col gap-5 rounded-2xl border bg-card/60 p-4 shadow-xs backdrop-blur-md sm:p-5"

const SEGMENT_GROUP_CLASS = "flex rounded-lg border bg-background/80 p-0.5 shadow-xs backdrop-blur-md"

const SEGMENT_CLASS =
  "flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"

const SEGMENT_ACTIVE_CLASS = "bg-muted text-foreground"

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
  const reducedMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const target = useGeographicTarget({ stage: geography, onConfirmed })
  const { values, update, issues } = target
  const [section, setSection] = useState<GeographySection>("targets")
  const [mode, setMode] = useState<GeographyMapMode>("include")
  const [tool, setTool] = useState<GeographyPickTool>("country")
  const [focus, setFocus] = useState<GlobeFocus | null>(null)
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const accentStyle = personaAccentStyle(persona.catalog, persona.current?.accentColorKey)
  const effectiveTool: GeographyPickTool = mode === "remote" ? "country" : tool
  const hintKey: GlobeHintKey = mode === "remote" ? "remote" : `${mode}_${effectiveTool}`
  const accepted = acceptedPhysicalArrangements(values)
  const issueCount = Object.keys(issues).length
  const disabled = target.isPending
  const sectionProps = { values, issues, disabled, update }

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  const focusOn = (latitude: number | null, longitude: number | null, kind: GlobeFocus["kind"]) => {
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
    const placeId = `country:${code}`
    const existing = (mode === "include" ? values.includes : values.excludes).find(
      (location) => location.place.placeId === placeId,
    )
    if (existing) {
      update((previous) => removeLocation(previous, mode, existing.id))
      setAnnouncement(tg("announce.removed", { name: existing.place.name }))
      return
    }
    addPlace(mode, { placeId, kind: "country", name: countryName(code), countryCode: code, latitude: null, longitude: null })
  }

  const pickCity = (city: GlobeCity) => {
    if (mode === "remote") {
      toggleRemoteCountry(city.countryCode)
      return
    }
    const existing = (mode === "include" ? values.includes : values.excludes).find(
      (location) => location.place.placeId === city.placeId,
    )
    if (existing) {
      update((previous) => removeLocation(previous, mode, existing.id))
      setAnnouncement(tg("announce.removed", { name: existing.place.name }))
      return
    }
    addPlace(mode, { kind: "city", ...city })
  }

  const pickPoint = (latitude: number, longitude: number) => {
    if (mode === "remote") return
    addPlace(mode, { placeId: pointPlaceId(latitude, longitude), kind: "point", name: "", countryCode: null, latitude, longitude })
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

  const selectFromGlobe = (role: LocationRole, id: string) => {
    setSection("targets")
    setSelectedLocationId(id)
    requestAnimationFrame(() =>
      document
        .querySelector(`[data-location-id="${id}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" }),
    )
    const location = locationById(values, role, id)
    if (location) setAnnouncement(labelOf(location.place))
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
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-6")}
    >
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

      <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)] xl:items-start 2xl:grid-cols-[19rem_minmax(0,1fr)_23rem]">
        <aside className={cn(PANEL_CLASS, "xl:col-start-1 xl:row-start-1")}>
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
          className="relative flex flex-col gap-2 xl:sticky xl:top-20 xl:col-start-2 xl:row-span-2 xl:row-start-1 2xl:row-span-1"
        >
          <h2 id="geography-map-title" className="sr-only">
            {tg("globe.title")}
          </h2>
          <GeographyGlobe
            values={values}
            mode={mode}
            tool={effectiveTool}
            focus={focus}
            reducedMotion={reducedMotion}
            selectedLocationId={selectedLocationId}
            onCountryPick={pickCountry}
            onCityPick={pickCity}
            onPointPick={pickPoint}
            onMarkerSelect={selectFromGlobe}
            countryName={countryName}
            className="h-[24rem] sm:h-[30rem] xl:h-[calc(100svh-9rem)] xl:min-h-[34rem]"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap justify-center gap-2 px-2 pt-1">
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
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: MODE_SWATCHES[option] }} />
                  {tg(`modes.${option}`)}
                </button>
              ))}
            </div>
            {mode !== "remote" ? (
              <div role="radiogroup" aria-label={tg("tools.label")} className={cn(SEGMENT_GROUP_CLASS, "pointer-events-auto")}>
                {GEOGRAPHY_PICK_TOOLS.map((option) => {
                  const Icon = option === "country" ? FlagIcon : CrosshairIcon
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={tool === option}
                      onClick={() => setTool(option)}
                      className={cn(SEGMENT_CLASS, tool === option && SEGMENT_ACTIVE_CLASS)}
                    >
                      <Icon aria-hidden="true" className="size-3.5" />
                      {tg(`tools.${option}`)}
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
          <p className="text-center text-xs text-pretty text-muted-foreground">
            {tg(`hints.${hintKey}`)} {tg("equivalentPath")}
          </p>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </section>

        <div
          id={geographySectionPanelId(section)}
          role="tabpanel"
          aria-labelledby={geographySectionTabId(section)}
          className={cn(
            PANEL_CLASS,
            "xl:col-start-1 xl:row-start-2 2xl:col-start-3 2xl:row-start-1 2xl:max-h-[calc(100svh-7rem)] 2xl:overflow-y-auto",
          )}
        >
          {section === "targets" ? (
            <>
              {searchField}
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
