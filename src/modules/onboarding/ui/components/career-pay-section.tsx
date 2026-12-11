"use client"

import { useMemo } from "react"
import { useLocale, useTranslations } from "next-intl"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import type { CareerObjectivesIssues, PayPeriod, UnpublishedPayHandling } from "@/modules/targeting/@types"
import { PAY_PERIODS, UNPUBLISHED_PAY_HANDLING } from "@/modules/targeting/constants/objectives"
import type { CurrencyChoices, CurrencyOption } from "@/modules/onboarding/@types"
import { issueAt, type DraftCompensation } from "@/modules/onboarding/hooks/career-objectives-draft"
import { IssueText } from "@/modules/onboarding/ui/components/career-objectives-fields"
import { currencySymbol } from "@/modules/onboarding/ui/components/career-objectives-format"

type CareerPaySectionProps = {
  enabled: boolean
  compensation: DraftCompensation
  currencies: CurrencyChoices
  issues: CareerObjectivesIssues
  disabled: boolean
  onToggle: (enabled: boolean) => void
  onChange: (change: Partial<DraftCompensation>) => void
}

function useCurrencyGroups(currencies: CurrencyChoices, locale: string) {
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "currency", fallback: "none" })
    const label = (option: CurrencyOption) => `${option.code} · ${names.of(option.code) ?? option.name}`
    const byCode = new Map(currencies.options.map((option) => [option.code, option]))
    const suggested = new Set(currencies.suggested)
    return {
      suggested: currencies.suggested
        .map((code) => byCode.get(code))
        .filter((option): option is CurrencyOption => option !== undefined)
        .map((option) => ({ code: option.code, label: label(option) })),
      others: currencies.options
        .filter((option) => !suggested.has(option.code))
        .map((option) => ({ code: option.code, label: label(option) }))
        .sort((a, b) => a.code.localeCompare(b.code)),
    }
  }, [currencies, locale])
}

export function CareerPaySection({
  enabled,
  compensation,
  currencies,
  issues,
  disabled,
  onToggle,
  onChange,
}: CareerPaySectionProps) {
  const t = useTranslations("onboarding.careerObjectives")
  const locale = useLocale()
  const groups = useCurrencyGroups(currencies, locale)
  const unavailable = currencies.state === "unavailable"
  const symbol = compensation.currency ? currencySymbol(locale, compensation.currency) : "¤"
  const currencyIssue = issueAt(issues, "compensation.currency")
  const minimumIssue = issueAt(issues, "compensation.minimum")
  const targetIssue = issueAt(issues, "compensation.target")

  const amountField = (field: "minimum" | "target", issue: typeof minimumIssue) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`career-pay-${field}`} className="text-xs font-medium text-muted-foreground">
        {t(`pay.${field}Label`)}
      </label>
      <InputGroup className="h-10">
        <InputGroupAddon className="min-w-6 text-xs">{symbol}</InputGroupAddon>
        <InputGroupInput
          id={`career-pay-${field}`}
          inputMode="decimal"
          autoComplete="off"
          value={compensation[field]}
          disabled={disabled}
          placeholder={t(`pay.${field}Placeholder`)}
          aria-invalid={issue !== null}
          aria-describedby={issue ? `career-pay-${field}-issue` : undefined}
          className="tabular-nums"
          onChange={(event) => onChange({ [field]: event.target.value })}
        />
        <InputGroupAddon align="inline-end" className="text-xs font-normal">
          {t(`pay.per.${compensation.period}`)}
        </InputGroupAddon>
      </InputGroup>
      <IssueText id={`career-pay-${field}-issue`} issue={issue} />
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      <label
        className={cn(
          "flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-colors has-data-checked:border-brand/50 has-data-checked:bg-brand/5",
          unavailable && !enabled && "cursor-not-allowed",
        )}
      >
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">{t("pay.toggle")}</span>
          <span className="text-xs text-pretty text-muted-foreground">
            {unavailable ? t("pay.currenciesUnavailable") : t("pay.toggleHint")}
          </span>
        </span>
        <Switch
          checked={enabled}
          disabled={disabled || (unavailable && !enabled)}
          onCheckedChange={(checked) => onToggle(checked)}
          className="mt-0.5"
        />
      </label>

      {enabled ? (
        <div className="flex flex-col gap-6 animate-in fade-in-0 slide-in-from-top-1 duration-200">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="career-pay-currency" className="text-xs font-medium text-muted-foreground">
                {t("pay.currencyLabel")}
              </label>
              <NativeSelect
                id="career-pay-currency"
                value={compensation.currency}
                disabled={disabled || unavailable}
                aria-invalid={currencyIssue !== null}
                aria-describedby={currencyIssue ? "career-pay-currency-issue" : undefined}
                className="w-full [&_select]:h-10"
                onChange={(event) => onChange({ currency: event.target.value })}
              >
                {compensation.currency === "" ? (
                  <NativeSelectOption value="" disabled>
                    {t("pay.currencyPlaceholder")}
                  </NativeSelectOption>
                ) : null}
                {groups.suggested.length > 0 ? (
                  <NativeSelectOptGroup label={t("pay.suggestedCurrencies")}>
                    {groups.suggested.map((option) => (
                      <NativeSelectOption key={option.code} value={option.code}>
                        {option.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                ) : null}
                <NativeSelectOptGroup label={t("pay.allCurrencies")}>
                  {groups.others.map((option) => (
                    <NativeSelectOption key={option.code} value={option.code}>
                      {option.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              </NativeSelect>
              <IssueText id="career-pay-currency-issue" issue={currencyIssue} />
            </div>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{t("pay.periodLegend")}</legend>
              <div role="radiogroup" aria-label={t("pay.periodLegend")} className="flex h-10 rounded-lg border bg-muted/40 p-0.5">
                {PAY_PERIODS.map((period: PayPeriod) => (
                  <button
                    key={period}
                    type="button"
                    role="radio"
                    aria-checked={compensation.period === period}
                    disabled={disabled}
                    onClick={() => onChange({ period })}
                    className={cn(
                      "flex flex-1 items-center justify-center rounded-md px-3 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
                      compensation.period === period && "bg-background text-foreground shadow-xs",
                    )}
                  >
                    {t(`pay.periods.${period}`)}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {amountField("minimum", minimumIssue)}
            {amountField("target", targetIssue)}
          </div>
          <p className="-mt-3 text-xs text-pretty text-muted-foreground">{t("pay.noConversion")}</p>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">{t("pay.unpublishedLegend")}</legend>
            <RadioGroup
              value={compensation.unpublished}
              disabled={disabled}
              onValueChange={(value) => onChange({ unpublished: value as UnpublishedPayHandling })}
              className="grid gap-2 sm:grid-cols-2"
            >
              {UNPUBLISHED_PAY_HANDLING.map((handling) => (
                <label
                  key={handling}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/40 has-data-checked:border-brand/60 has-data-checked:bg-brand/5"
                >
                  <RadioGroupItem value={handling} className="mt-0.5" />
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium">{t(`pay.unpublished.${handling}.title`)}</span>
                    <span className="text-xs text-pretty text-muted-foreground">{t(`pay.unpublished.${handling}.body`)}</span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </fieldset>
        </div>
      ) : null}
    </div>
  )
}
