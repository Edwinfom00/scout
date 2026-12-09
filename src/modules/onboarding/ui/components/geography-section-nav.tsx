"use client"

import { useRef } from "react"
import { BriefcaseBusinessIcon, CheckIcon, MapPinnedIcon, PlaneIcon, ShieldCheckIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { GeographyIssues } from "@/modules/geography/@types"
import type { GeographySection } from "@/modules/onboarding/@types"
import { GEOGRAPHY_SECTIONS } from "@/modules/onboarding/constants/geography"
import {
  acceptedPhysicalArrangements,
  acceptsRemote,
  type GeographyDraftValues,
} from "@/modules/onboarding/hooks/geography-draft"

const SECTION_ICONS: Record<GeographySection, typeof MapPinnedIcon> = {
  targets: MapPinnedIcon,
  arrangement: BriefcaseBusinessIcon,
  mobility: PlaneIcon,
  sponsorship: ShieldCheckIcon,
}

const SECTION_ISSUE_PATHS: Record<GeographySection, readonly string[]> = {
  targets: ["includes", "excludes"],
  arrangement: ["workArrangements", "remote"],
  mobility: ["relocation"],
  sponsorship: ["workAuthorizations", "unknownSponsorship"],
}

export function geographySectionPanelId(section: GeographySection) {
  return `geography-section-${section}`
}

export function geographySectionTabId(section: GeographySection) {
  return `geography-tab-${section}`
}

function isComplete(section: GeographySection, values: GeographyDraftValues) {
  if (section === "targets") return acceptedPhysicalArrangements(values).length === 0 || values.includes.length > 0
  if (section === "arrangement") {
    return values.workArrangements.length > 0 && (!acceptsRemote(values) || values.remoteCountries.length > 0)
  }
  if (section === "mobility") return values.relocation.stance !== "unknown"
  return values.workAuthorizations.length > 0
}

function hasIssue(section: GeographySection, issues: GeographyIssues) {
  return Object.keys(issues).some((path) =>
    SECTION_ISSUE_PATHS[section].some((prefix) => path === prefix || path.startsWith(`${prefix}.`)),
  )
}

type GeographySectionNavProps = {
  active: GeographySection
  values: GeographyDraftValues
  issues: GeographyIssues
  onChange: (section: GeographySection) => void
}

export function GeographySectionNav({ active, values, issues, onChange }: GeographySectionNavProps) {
  const t = useTranslations("onboarding.geography.sections")
  const tg = useTranslations("onboarding.geography")
  const listRef = useRef<HTMLDivElement>(null)

  const summaryOf = (section: GeographySection) => {
    if (section === "targets") {
      return values.includes.length + values.excludes.length === 0
        ? t("targets.empty")
        : t("targets.summary", { includes: values.includes.length, excludes: values.excludes.length })
    }
    if (section === "arrangement") {
      return values.workArrangements.length === 0
        ? t("arrangement.empty")
        : values.workArrangements.map((arrangement) => tg(`arrangements.${arrangement}`)).join(", ")
    }
    if (section === "mobility") return tg(`relocation.stances.${values.relocation.stance}`)
    return values.workAuthorizations.length === 0
      ? t("sponsorship.empty")
      : t("sponsorship.summary", { count: values.workAuthorizations.length })
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = GEOGRAPHY_SECTIONS.indexOf(active)
    const last = GEOGRAPHY_SECTIONS.length - 1
    const next =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? index >= last ? 0 : index + 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? index <= 0 ? last : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null
    if (next === null) return
    event.preventDefault()
    const section = GEOGRAPHY_SECTIONS[next]
    onChange(section)
    listRef.current?.querySelector<HTMLButtonElement>(`#${geographySectionTabId(section)}`)?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-orientation="vertical"
      aria-label={t("label")}
      onKeyDown={onKeyDown}
      className="flex flex-col gap-1"
    >
      {GEOGRAPHY_SECTIONS.map((section) => {
        const Icon = SECTION_ICONS[section]
        const selected = section === active
        const complete = isComplete(section, values)
        const invalid = hasIssue(section, issues)
        return (
          <button
            key={section}
            id={geographySectionTabId(section)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={geographySectionPanelId(section)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(section)}
            className={cn(
              "group flex items-center gap-3 rounded-xl border border-transparent p-2.5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              selected ? "border-brand/50 bg-brand/8" : "hover:bg-muted/60",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                selected ? "border-brand/40 bg-brand/10 text-brand" : "bg-muted/40 text-muted-foreground",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium">{t(`${section}.title`)}</span>
              <span className={cn("truncate text-xs", invalid ? "text-destructive" : "text-muted-foreground")}>
                {invalid ? t("needsAttention") : summaryOf(section)}
              </span>
            </span>
            {complete && !invalid ? (
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                <CheckIcon aria-hidden="true" className="size-3" />
                <span className="sr-only">{t("complete")}</span>
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
