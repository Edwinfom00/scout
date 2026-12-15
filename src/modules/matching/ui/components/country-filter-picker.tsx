"use client"

import { useMemo } from "react"
import { countries } from "country-flag-icons"
import { PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PropertyPicker } from "@/components/shared/property-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { cn } from "@/lib/utils"
import { FEED_COUNTRY_LIMIT } from "@/modules/matching/constants/feed"
import { useCountryName } from "@/modules/matching/hooks/use-country-name"

const COUNTRY_CODES = countries.filter((code) => /^[A-Z]{2}$/.test(code))

const PILL_CLASS = cn(PROPERTY_PILL_CLASS, "h-8 max-w-64 px-3 text-[13px]")

type CountryFilterPickerProps = {
  selected: readonly string[]
  onChange: (codes: string[]) => void
}

export function CountryFilterPicker({ selected, onChange }: CountryFilterPickerProps) {
  const t = useTranslations("matching.filters")
  const countryName = useCountryName()
  const options = useMemo(
    () =>
      COUNTRY_CODES.filter((code) => !selected.includes(code))
        .map((code) => ({ value: code, label: countryName(code) }))
        .sort((left, right) => left.label.localeCompare(right.label)),
    [countryName, selected],
  )
  const full = selected.length >= FEED_COUNTRY_LIMIT

  return (
    <>
      {selected.map((code) => (
        <button
          key={code}
          type="button"
          className={cn(PILL_CLASS, "border-brand/40 bg-brand/10 text-brand hover:bg-brand/15")}
          aria-label={t("removeCountry", { country: countryName(code) })}
          onClick={() => onChange(selected.filter((item) => item !== code))}
        >
          <span>{countryName(code)}</span>
          <XIcon aria-hidden />
        </button>
      ))}
      <PropertyPicker
        options={options}
        selected={null}
        onSelect={(code) => onChange([...selected, code])}
        placeholder={t("countriesSearch")}
        emptyText={t("countriesEmpty")}
        disabled={full}
        render={<button type="button" className={cn(PILL_CLASS, "border-dashed text-muted-foreground")} />}
      >
        <PlusIcon aria-hidden />
        <span>{t("countriesPlaceholder")}</span>
      </PropertyPicker>
    </>
  )
}
