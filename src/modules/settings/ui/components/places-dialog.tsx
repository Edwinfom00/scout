"use client"

import { useState } from "react"
import { CheckIcon, MapPinIcon, SearchIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { GeographicTargetContent, PlaceCandidate, SearchablePlaceKind } from "@/modules/geography/@types"
import {
  LOCATION_PRIORITIES,
  PHYSICAL_ARRANGEMENTS,
  RELOCATION_STANCES,
  SEARCHABLE_PLACE_KINDS,
  WORK_ARRANGEMENTS,
} from "@/modules/geography/constants/target"
import { useCountryName } from "@/modules/settings/hooks/use-country-name"
import {
  addPlace,
  removePlace,
  setPriority,
  toggleArrangement,
  toggleLocationArrangement,
  toggleRemoteCountry,
  type PlaceList,
} from "@/modules/settings/hooks/places-values"
import { usePlaceSearch, usePlacesEditor, type PlacesEditor } from "@/modules/settings/hooks/use-places-editor"
import { SettingsFormDialog } from "@/modules/settings/ui/components/settings-form-dialog"

type PlacesDialogProps = {
  open: boolean
  target: GeographicTargetContent | null
  onClose: () => void
}

const COUNTRY_KINDS: readonly SearchablePlaceKind[] = ["country"]

function ToggleChip({
  pressed,
  onClick,
  disabled,
  children,
}: {
  pressed: boolean
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        pressed ? "border-brand/40 bg-brand/10 text-brand" : "bg-background text-foreground hover:bg-muted",
      )}
    >
      {pressed ? <CheckIcon className="size-3.5" aria-hidden /> : null}
      {children}
    </button>
  )
}

function PlaceSearch({
  label,
  kinds,
  disabled,
  onPick,
}: {
  label: string
  kinds: readonly SearchablePlaceKind[]
  disabled: boolean
  onPick: (place: PlaceCandidate) => void
}) {
  const t = useTranslations("settings.places")
  const search = usePlaceSearch(kinds)

  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        aria-label={label}
        placeholder={label}
        value={search.query}
        disabled={disabled}
        className="h-10 rounded-md pl-9"
        onChange={(event) => search.setQuery(event.target.value)}
      />
      {search.isSearching ? (
        <Spinner className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground" />
      ) : null}
      {search.results.length > 0 ? (
        <ul className="absolute inset-x-0 top-11 z-10 max-h-64 overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
          {search.results.map((place) => (
            <li key={place.placeId}>
              <button
                type="button"
                className="flex w-full cursor-pointer items-start gap-2 rounded-sm px-2.5 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted"
                onClick={() => {
                  onPick(place)
                  search.clear()
                }}
              >
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{place.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[t(`kinds.${place.kind}`), place.regionName, place.countryName].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function Group({ title, issue, children }: { title: string; issue?: string; children: React.ReactNode }) {
  const t = useTranslations("settings.places.issues")
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-1 text-sm font-semibold text-foreground">{title}</legend>
      {children}
      {issue ? <p className="text-xs font-medium text-destructive">{t.has(issue as never) ? t(issue as never) : t("invalid_value")}</p> : null}
    </fieldset>
  )
}

function firstIssue(issues: Readonly<Record<string, string>>, prefix: string) {
  return Object.entries(issues).find(([path]) => path === prefix || path.startsWith(`${prefix}.`))?.[1]
}

function PlacesForm({ editor }: { editor: PlacesEditor }) {
  const t = useTranslations("settings.places")
  const countryName = useCountryName()
  const { draft, update, isPending, issues } = editor
  const pick = (list: PlaceList) => (place: PlaceCandidate) =>
    update((current) => addPlace(current, list, place, crypto.randomUUID()))
  const physical = PHYSICAL_ARRANGEMENTS.filter((arrangement) => draft.workArrangements.includes(arrangement))

  return (
    <>
      <Group title={t("arrangements")} issue={issues.workArrangements}>
        <div className="flex flex-wrap gap-2">
          {WORK_ARRANGEMENTS.map((arrangement) => (
            <ToggleChip
              key={arrangement}
              pressed={draft.workArrangements.includes(arrangement)}
              disabled={isPending}
              onClick={() => update((current) => toggleArrangement(current, arrangement))}
            >
              {t(`arrangement.${arrangement}`)}
            </ToggleChip>
          ))}
        </div>
      </Group>

      {physical.length > 0 ? (
        <Group title={t("destinations")} issue={firstIssue(issues, "includes")}>
          <PlaceSearch label={t("searchDestination")} kinds={SEARCHABLE_PLACE_KINDS} disabled={isPending} onPick={pick("includes")} />
          <ul className="flex flex-col divide-y rounded-md border">
            {draft.includes.length === 0 ? (
              <li className="px-3 py-3 text-sm text-muted-foreground">{t("noDestination")}</li>
            ) : null}
            {draft.includes.map((location, index) => (
              <li key={location.id} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{location.place.name}</p>
                  {firstIssue(issues, `includes.${index}`) ? (
                    <p className="text-xs text-destructive">{t(`issues.${firstIssue(issues, `includes.${index}`)}` as never)}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {physical.map((arrangement) => (
                    <ToggleChip
                      key={arrangement}
                      pressed={location.arrangements.includes(arrangement)}
                      disabled={isPending}
                      onClick={() => update((current) => toggleLocationArrangement(current, location.id, arrangement))}
                    >
                      {t(`arrangement.${arrangement}`)}
                    </ToggleChip>
                  ))}
                  <NativeSelect
                    aria-label={t("priorityOf", { name: location.place.name })}
                    value={location.priority}
                    disabled={isPending}
                    className="[&_select]:h-8 [&_select]:rounded-md"
                    onChange={(event) =>
                      update((current) => setPriority(current, location.id, event.target.value as typeof location.priority))
                    }
                  >
                    {LOCATION_PRIORITIES.map((priority) => (
                      <NativeSelectOption key={priority} value={priority}>
                        {t(`priority.${priority}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <button
                    type="button"
                    aria-label={t("remove", { name: location.place.name })}
                    disabled={isPending}
                    onClick={() => update((current) => removePlace(current, "includes", location.id))}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <XIcon className="size-4" aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Group>
      ) : null}

      {draft.workArrangements.includes("remote") ? (
        <Group title={t("remote")} issue={firstIssue(issues, "remote")}>
          <PlaceSearch
            label={t("searchCountry")}
            kinds={COUNTRY_KINDS}
            disabled={isPending}
            onPick={(place) => {
              if (place.countryCode) update((current) => toggleRemoteCountry(current, place.countryCode as string))
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            {draft.remoteCountries.length === 0 ? <p className="text-sm text-muted-foreground">{t("noCountry")}</p> : null}
            {draft.remoteCountries.map((code) => (
              <span key={code} className="inline-flex items-center gap-1 rounded-full border bg-background py-1 pr-1 pl-3 text-sm">
                {countryName(code)}
                <button
                  type="button"
                  aria-label={t("remove", { name: countryName(code) })}
                  disabled={isPending}
                  onClick={() => update((current) => toggleRemoteCountry(current, code))}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <XIcon className="size-3.5" aria-hidden />
                </button>
              </span>
            ))}
          </div>
        </Group>
      ) : null}

      <Group title={t("avoided")} issue={firstIssue(issues, "excludes")}>
        <PlaceSearch label={t("searchAvoided")} kinds={SEARCHABLE_PLACE_KINDS} disabled={isPending} onPick={pick("excludes")} />
        <div className="flex flex-wrap gap-1.5">
          {draft.excludes.length === 0 ? <p className="text-sm text-muted-foreground">{t("noAvoided")}</p> : null}
          {draft.excludes.map((location) => (
            <span key={location.id} className="inline-flex items-center gap-1 rounded-full border bg-muted py-1 pr-1 pl-3 text-sm">
              {location.place.name}
              <button
                type="button"
                aria-label={t("remove", { name: location.place.name })}
                disabled={isPending}
                onClick={() => update((current) => removePlace(current, "excludes", location.id))}
                className="flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <XIcon className="size-3.5" aria-hidden />
              </button>
            </span>
          ))}
        </div>
      </Group>

      <Group title={t("relocation")} issue={firstIssue(issues, "relocation")}>
        <NativeSelect
          aria-label={t("relocation")}
          value={draft.relocation.stance}
          disabled={isPending}
          className="w-full sm:w-80 [&_select]:h-10 [&_select]:rounded-md"
          onChange={(event) =>
            update((current) => ({
              ...current,
              relocation: { ...current.relocation, stance: event.target.value as typeof current.relocation.stance },
            }))
          }
        >
          {RELOCATION_STANCES.map((stance) => (
            <NativeSelectOption key={stance} value={stance}>
              {t(`stances.${stance}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Group>
    </>
  )
}

export function PlacesDialog({ open, target, onClose }: PlacesDialogProps) {
  const t = useTranslations("settings.places")
  const editor = usePlacesEditor(target)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) editor.reset()
  }

  return (
    <SettingsFormDialog
      open={open}
      title={t("title")}
      description={t("description")}
      isDirty={editor.isDirty}
      isPending={editor.isPending}
      error={editor.error}
      onClose={onClose}
      onSubmit={async (event) => {
        event?.preventDefault()
        if (await editor.save()) onClose()
      }}
    >
      <PlacesForm editor={editor} />
    </SettingsFormDialog>
  )
}
