"use client"

import { useMemo } from "react"
import { countries } from "country-flag-icons"
import { PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PropertyPicker } from "@/components/shared/property-picker"
import { Button } from "@/components/ui/button"
import { FEED_COUNTRY_LIMIT } from "@/modules/matching/constants/feed"
import { useCountryName } from "@/modules/matching/hooks/use-country-name"

const COUNTRY_CODES = countries.filter((code) => /^[A-Z]{2}$/.test(code))

type CountryFilterPickerProps = {
  id: string
  selected: readonly string[]
  onChange: (codes: string[]) => void
}

export function CountryFilterPicker({ id, selected, onChange }: CountryFilterPickerProps) {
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
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-1.5">
        {selected.map((code) => (
          <li key={code}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 rounded-md border-brand/40 bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand"
              aria-label={t("removeCountry", { country: countryName(code) })}
              onClick={() => onChange(selected.filter((item) => item !== code))}
            >
              {countryName(code)}
              <XIcon data-icon="inline-end" aria-hidden />
            </Button>
          </li>
        ))}
        <li>
          <PropertyPicker
            options={options}
            selected={null}
            onSelect={(code) => onChange([...selected, code])}
            placeholder={t("countriesSearch")}
            emptyText={t("countriesEmpty")}
            disabled={full}
            render={
              <Button id={id} type="button" variant="outline" size="sm" className="h-7 rounded-md text-muted-foreground" />
            }
          >
            <PlusIcon data-icon="inline-start" aria-hidden />
            {t("countriesPlaceholder")}
          </PropertyPicker>
        </li>
      </ul>
    </div>
  )
}
