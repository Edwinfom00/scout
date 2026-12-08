"use client"

import { useMemo, useState } from "react"
import { GlobeIcon, MapPinIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { SearchDialog, type SearchDialogGroup } from "@/components/shared/search-dialog"
import { cn } from "@/lib/utils"
import { PLACE_DATA_ATTRIBUTION, PLACE_SEARCH_LIMITS } from "@/modules/geography/constants/places"
import { useLocationSearch } from "@/modules/onboarding/hooks/use-location-search"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

type LocationFieldProps = {
  value: string
  onChange: (value: string) => void
  invalid: boolean
}

function CountryChip({ code }: { code: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-7 shrink-0 items-center justify-center rounded-sm border bg-muted font-mono text-[10px] font-medium text-muted-foreground"
    >
      {code}
    </span>
  )
}

export function LocationField({ value, onChange, invalid }: LocationFieldProps) {
  const t = useTranslations("onboarding.profile.location")
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const search = useLocationSearch(open)
  const countries = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale])
  const remote = t("remote")
  const trimmed = search.query.trim().toLocaleLowerCase()

  const groups: SearchDialogGroup[] = [
    {
      key: "remote",
      items:
        trimmed === "" || remote.toLocaleLowerCase().includes(trimmed)
          ? [{ value: "remote", label: remote, icon: <GlobeIcon aria-hidden="true" className="size-4 text-muted-foreground" /> }]
          : [],
    },
    {
      key: "cities",
      heading: t("cities"),
      items: search.places.map((place) => {
        const country = countries.of(place.countryCode) ?? place.countryCode
        return {
          value: `place:${place.id}`,
          label: `${place.city}, ${country}`,
          icon: <CountryChip code={place.countryCode} />,
        }
      }),
    },
  ]

  const changeOpen = (next: boolean) => {
    setOpen(next)
    if (!next) search.reset()
  }

  return (
    <>
      <button
        type="button"
        data-invalid={invalid}
        onClick={() => setOpen(true)}
        className={cn(PROPERTY_PILL_CLASS, !value.trim() && "text-muted-foreground")}
      >
        <MapPinIcon aria-hidden="true" />
        <span>{value.trim() || t("label")}</span>
      </button>
      <SearchDialog
        open={open}
        onOpenChange={changeOpen}
        title={t("title")}
        description={t("description")}
        placeholder={t("placeholder")}
        query={search.query}
        onQueryChange={search.setQuery}
        maxLength={Math.min(PLACE_SEARCH_LIMITS.queryMax, PROFILE_LIMITS.location)}
        groups={groups}
        selectedLabel={value.trim()}
        onSelect={onChange}
        loading={search.loading}
        emptyText={search.query.trim().length < PLACE_SEARCH_LIMITS.queryMin ? t("typeToSearch") : t("noResults")}
        freeTextLabel={(query) => t("useText", { query })}
        clearLabel={t("clear")}
        closeLabel={t("close")}
        footer={t("attribution", { source: PLACE_DATA_ATTRIBUTION })}
      />
    </>
  )
}
