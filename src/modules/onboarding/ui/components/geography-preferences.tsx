"use client"

import { Building2Icon, HouseIcon, LaptopIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import type {
  GeographyIssue,
  GeographyIssues,
  RelocationStance,
  UnknownSponsorshipHandling,
  WorkArrangement,
  WorkAuthorizationStatus,
} from "@/modules/geography/@types"
import {
  GEOGRAPHY_LIMITS,
  RELOCATION_STANCES,
  UNKNOWN_SPONSORSHIP_HANDLING,
  WORK_ARRANGEMENTS,
  WORK_AUTHORIZATION_STATUSES,
} from "@/modules/geography/constants/target"
import {
  acceptsRemote,
  relocationAllowsCountries,
  sectionIssueOf,
  toggleCountry,
  toggleValue,
  type GeographyDraftValues,
} from "@/modules/onboarding/hooks/geography-draft"
import { useCountryName } from "@/modules/onboarding/ui/components/geography-format"
import { PlaceCombobox } from "@/modules/onboarding/ui/components/place-combobox"

const ARRANGEMENT_ICONS: Record<WorkArrangement, typeof LaptopIcon> = {
  onsite: Building2Icon,
  hybrid: HouseIcon,
  remote: LaptopIcon,
}

const COUNTRY_KINDS = ["country"] as const

type CountryListFieldProps = {
  id: string
  legend: string
  hint: string
  codes: readonly string[]
  limit: number
  issue: GeographyIssue | null
  disabled: boolean
  tone?: "remote" | "default"
  onChange: (codes: string[]) => void
}

function CountryListField({ id, legend, hint, codes, limit, issue, disabled, tone = "default", onChange }: CountryListFieldProps) {
  const t = useTranslations("onboarding.geography")
  const countryName = useCountryName()
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={`${id}-hint${issue ? ` ${id}-issue` : ""}`}>
      <legend className="text-sm font-medium">{legend}</legend>
      <p id={`${id}-hint`} className="text-xs text-pretty text-muted-foreground">
        {hint}
      </p>
      {codes.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {codes.map((code) => (
            <li key={code} className={cn(PROPERTY_PILL_CLASS, "pr-1", tone === "remote" && "border-teal-500/40 bg-teal-500/10")}>
              <span>{countryName(code)}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={t("countries.remove", { name: countryName(code) })}
                onClick={() => onChange(codes.filter((item) => item !== code))}
                className="flex size-5 items-center justify-center rounded-full hover:bg-foreground/10"
              >
                <XIcon aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <PlaceCombobox
        kinds={COUNTRY_KINDS}
        label={t("countries.add", { legend })}
        placeholder={t("countries.placeholder")}
        disabled={disabled || codes.length >= limit}
        invalid={issue !== null}
        isPicked={(place) => place.countryCode !== null && codes.includes(place.countryCode)}
        onPick={(place) => {
          if (place.countryCode && !codes.includes(place.countryCode)) onChange(toggleCountry(codes, place.countryCode, limit))
        }}
      />
      {issue ? (
        <p id={`${id}-issue`} className="text-xs text-destructive">
          {t(`issues.${issue}`)}
        </p>
      ) : null}
    </fieldset>
  )
}

export type GeographySectionProps = {
  values: GeographyDraftValues
  issues: GeographyIssues
  disabled: boolean
  update: (change: (previous: GeographyDraftValues) => GeographyDraftValues) => void
}

export function WorkArrangementSection({ values, issues, disabled, update }: GeographySectionProps) {
  const t = useTranslations("onboarding.geography")
  const arrangementsIssue = sectionIssueOf(issues, "workArrangements")
  const remoteIssue = sectionIssueOf(issues, "remote")
  return (
    <div className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3" aria-describedby={arrangementsIssue ? "geography-arrangements-issue" : undefined}>
        <legend className="mb-1 text-sm font-semibold">{t("arrangements.legend")}</legend>
        <div className="grid grid-cols-3 gap-2">
          {WORK_ARRANGEMENTS.map((arrangement) => {
            const Icon = ARRANGEMENT_ICONS[arrangement]
            const pressed = values.workArrangements.includes(arrangement)
            return (
              <button
                key={arrangement}
                type="button"
                aria-pressed={pressed}
                disabled={disabled}
                onClick={() =>
                  update((previous) => ({
                    ...previous,
                    workArrangements: toggleValue(previous.workArrangements, arrangement),
                  }))
                }
                className={cn(
                  "flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
                  pressed ? "border-brand/60 bg-brand/5" : "hover:bg-muted/60",
                )}
              >
                <Icon aria-hidden="true" className={cn("size-4", pressed ? "text-brand" : "text-muted-foreground")} />
                <span className="font-medium">{t(`arrangements.${arrangement}`)}</span>
              </button>
            )
          })}
        </div>
        {arrangementsIssue ? (
          <p id="geography-arrangements-issue" className="text-xs text-destructive">
            {t(`issues.${arrangementsIssue}`)}
          </p>
        ) : null}
      </fieldset>

      {acceptsRemote(values) ? (
        <CountryListField
          id="geography-remote"
          legend={t("remote.legend")}
          hint={t("remote.hint")}
          codes={values.remoteCountries}
          limit={GEOGRAPHY_LIMITS.remoteCountries}
          issue={remoteIssue}
          disabled={disabled}
          tone="remote"
          onChange={(remoteCountries) => update((previous) => ({ ...previous, remoteCountries }))}
        />
      ) : null}
    </div>
  )
}

export function RelocationSection({ values, issues, disabled, update }: GeographySectionProps) {
  const t = useTranslations("onboarding.geography")
  const relocationIssue = sectionIssueOf(issues, "relocation")
  return (
    <div className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t("relocation.legend")}</legend>
        <RadioGroup
          value={values.relocation.stance}
          disabled={disabled}
          onValueChange={(stance) =>
            update((previous) => ({
              ...previous,
              relocation: { ...previous.relocation, stance: stance as RelocationStance },
            }))
          }
          className="grid gap-2 sm:grid-cols-2"
        >
          {RELOCATION_STANCES.map((stance) => (
            <label
              key={stance}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-sm has-data-checked:border-brand/60 has-data-checked:bg-brand/5"
            >
              <RadioGroupItem value={stance} />
              {t(`relocation.stances.${stance}`)}
            </label>
          ))}
        </RadioGroup>
        {relocationAllowsCountries(values.relocation.stance) ? (
          <CountryListField
            id="geography-relocation"
            legend={t("relocation.countriesLegend")}
            hint={t("relocation.countriesHint")}
            codes={values.relocation.countries}
            limit={GEOGRAPHY_LIMITS.relocationCountries}
            issue={relocationIssue}
            disabled={disabled}
            onChange={(countries) =>
              update((previous) => ({ ...previous, relocation: { ...previous.relocation, countries } }))
            }
          />
        ) : relocationIssue ? (
          <p className="text-xs text-destructive">{t(`issues.${relocationIssue}`)}</p>
        ) : null}
      </fieldset>
    </div>
  )
}

export function SponsorshipSection({ values, issues, disabled, update }: GeographySectionProps) {
  const t = useTranslations("onboarding.geography")
  const countryName = useCountryName()
  const authorizationsIssue = issues.workAuthorizations ?? null
  const sponsorshipIssue = sectionIssueOf(issues, "unknownSponsorship")
  const authorizedCodes = values.workAuthorizations.map((authorization) => authorization.countryCode)
  return (
    <div className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t("authorization.legend")}</legend>
        <p className="text-xs text-pretty text-muted-foreground">{t("authorization.hint")}</p>
        {values.workAuthorizations.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {values.workAuthorizations.map((authorization, index) => {
              const selectId = `geography-authorization-${index}`
              const rowIssue = sectionIssueOf(issues, `workAuthorizations.${index}`)
              return (
                <li key={authorization.countryCode} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <label htmlFor={selectId} className="min-w-0 flex-1 truncate text-sm">
                      {countryName(authorization.countryCode)}
                    </label>
                    <NativeSelect
                      id={selectId}
                      size="sm"
                      value={authorization.status}
                      disabled={disabled}
                      onChange={(event) =>
                        update((previous) => ({
                          ...previous,
                          workAuthorizations: previous.workAuthorizations.map((item) =>
                            item.countryCode === authorization.countryCode
                              ? { ...item, status: event.target.value as WorkAuthorizationStatus }
                              : item,
                          ),
                        }))
                      }
                    >
                      {WORK_AUTHORIZATION_STATUSES.map((status) => (
                        <NativeSelectOption key={status} value={status}>
                          {t(`authorization.statuses.${status}`)}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled}
                      aria-label={t("countries.remove", { name: countryName(authorization.countryCode) })}
                      onClick={() =>
                        update((previous) => ({
                          ...previous,
                          workAuthorizations: previous.workAuthorizations.filter(
                            (item) => item.countryCode !== authorization.countryCode,
                          ),
                        }))
                      }
                    >
                      <XIcon />
                    </Button>
                  </div>
                  {rowIssue ? <p className="text-xs text-destructive">{t(`issues.${rowIssue}`)}</p> : null}
                </li>
              )
            })}
          </ul>
        ) : null}
        <PlaceCombobox
          kinds={COUNTRY_KINDS}
          label={t("authorization.add")}
          placeholder={t("countries.placeholder")}
          disabled={disabled || values.workAuthorizations.length >= GEOGRAPHY_LIMITS.workAuthorizations}
          isPicked={(place) => place.countryCode !== null && authorizedCodes.includes(place.countryCode)}
          onPick={(place) => {
            const code = place.countryCode
            if (!code || authorizedCodes.includes(code)) return
            update((previous) => ({
              ...previous,
              workAuthorizations: [...previous.workAuthorizations, { countryCode: code, status: "authorized" }],
            }))
          }}
        />
        {authorizationsIssue ? <p className="text-xs text-destructive">{t(`issues.${authorizationsIssue}`)}</p> : null}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t("sponsorship.legend")}</legend>
        <p className="text-xs text-pretty text-muted-foreground">{t("sponsorship.hint")}</p>
        <RadioGroup
          value={values.unknownSponsorship}
          disabled={disabled}
          onValueChange={(value) =>
            update((previous) => ({ ...previous, unknownSponsorship: value as UnknownSponsorshipHandling }))
          }
          className="flex flex-col gap-2"
        >
          {UNKNOWN_SPONSORSHIP_HANDLING.map((handling) => (
            <label
              key={handling}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-sm has-data-checked:border-brand/60 has-data-checked:bg-brand/5"
            >
              <RadioGroupItem value={handling} className="mt-0.5" />
              <span className="flex flex-col">
                <span className="font-medium">{t(`sponsorship.options.${handling}.title`)}</span>
                <span className="text-xs text-muted-foreground">{t(`sponsorship.options.${handling}.body`)}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
        {sponsorshipIssue ? <p className="text-xs text-destructive">{t(`issues.${sponsorshipIssue}`)}</p> : null}
      </fieldset>
    </div>
  )
}
