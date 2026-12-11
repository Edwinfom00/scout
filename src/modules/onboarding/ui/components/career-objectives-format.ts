import { parseAmount } from "@/modules/onboarding/hooks/career-objectives-draft"

export function currencySymbol(locale: string, currency: string) {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0)
    return parts.find((part) => part.type === "currency")?.value ?? currency
  } catch {
    return currency
  }
}

export function formatMoney(locale: string, currency: string, value: string) {
  const amount = parseAmount(value)
  if (amount === null || Number.isNaN(amount) || currency === "") return null
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

export function formatList(locale: string, values: readonly string[], type: "conjunction" | "disjunction" = "conjunction") {
  return new Intl.ListFormat(locale, { style: "long", type }).format(values)
}
