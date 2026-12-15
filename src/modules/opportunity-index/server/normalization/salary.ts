import type { ExtractedCompensation, OpportunityPayPeriod, OpportunitySalary } from "@/modules/opportunity-index/@types"
import { collapseWhitespace, foldKey } from "@/modules/opportunity-index/server/normalization/text"

const CURRENCY_MARKERS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bus\$|\busd\b/i, "USD"],
  [/\bc\$|\bca\$|\bcad\b/i, "CAD"],
  [/\ba\$|\bau\$|\baud\b/i, "AUD"],
  [/\bnz\$|\bnzd\b/i, "NZD"],
  [/€|\beur\b|\beuros?\b/i, "EUR"],
  [/£|\bgbp\b/i, "GBP"],
  [/\bchf\b/i, "CHF"],
  [/\bsek\b/i, "SEK"],
  [/\bnok\b/i, "NOK"],
  [/\bdkk\b/i, "DKK"],
  [/\bpln\b|zł/i, "PLN"],
  [/₹|\binr\b/i, "INR"],
  [/\br\$|\bbrl\b/i, "BRL"],
  [/\bzar\b/i, "ZAR"],
  [/\bjpy\b|¥/i, "JPY"],
  [/\bsgd\b|\bs\$/i, "SGD"],
  [/\bmxn\b/i, "MXN"],
  [/\bxaf\b/i, "XAF"],
  [/\bxof\b/i, "XOF"],
  [/₦|\bngn\b/i, "NGN"],
  [/\bkes\b/i, "KES"],
  [/\bmad\b/i, "MAD"],
]

const PERIOD_WORDS: ReadonlyArray<readonly [OpportunityPayPeriod, RegExp]> = [
  ["hour", /\b(hour|hourly|hr|per hour|an hour|par heure|stunde)\b/],
  ["day", /\b(day|daily|per day|a day|par jour|tjm|tag)\b/],
  ["week", /\b(week|weekly|per week|par semaine|woche)\b/],
  ["month", /\b(month|monthly|per month|par mois|mensuel|monat)\b/],
  ["year", /\b(year|yearly|annual|annually|per annum|per year|yr|par an|annuel|jahr)\b/],
]

const ISO_CURRENCY = /^[A-Z]{3}$/

export function normalizeCurrency(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (ISO_CURRENCY.test(trimmed.toUpperCase()) && trimmed.length === 3) return trimmed.toUpperCase()
  for (const [pattern, code] of CURRENCY_MARKERS) if (pattern.test(trimmed)) return code
  return null
}

export function normalizePayPeriod(value: string | null | undefined): OpportunityPayPeriod | null {
  if (!value) return null
  const key = foldKey(value.replace(/^1\s+/, ""))
  if (key === "") return null
  for (const [period, pattern] of PERIOD_WORDS) if (pattern.test(key)) return period
  return null
}

function parseAmount(raw: string, magnitude: string | undefined): number | null {
  const compact = raw.replace(/[\s  ']/g, "")
  let value: number
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(compact)) value = Number.parseFloat(compact.replace(/,/g, ""))
  else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(compact)) value = Number.parseFloat(compact.replace(/\./g, "").replace(",", "."))
  else value = Number.parseFloat(compact.replace(",", "."))
  if (!Number.isFinite(value)) return null
  if (magnitude?.toLowerCase() === "k") value *= 1_000
  if (magnitude?.toLowerCase() === "m") value *= 1_000_000
  return Math.round(value * 100) / 100
}

const AMOUNT = /(\d[\d\s  .,']*\d|\d)\s*(k|m)?\b/gi

const MAXIMUM_AMOUNT = 100_000_000

export function parseSalarySummary(summary: string | null | undefined): OpportunitySalary | null {
  if (!summary) return null
  const text = collapseWhitespace(summary)
  const currency = normalizeCurrency(text)
  const amounts: number[] = []
  AMOUNT.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = AMOUNT.exec(text)) !== null && amounts.length < 2) {
    const amount = parseAmount(match[1], match[2])
    if (amount !== null && amount >= 1 && amount <= MAXIMUM_AMOUNT) amounts.push(amount)
  }
  if (amounts.length === 0 || currency === null) return null
  const minimum = Math.min(...amounts)
  const maximum = amounts.length > 1 ? Math.max(...amounts) : null
  return { minimum, maximum: maximum === minimum ? null : maximum, currency, period: normalizePayPeriod(text) }
}

function validAmount(value: number | null) {
  return value !== null && Number.isFinite(value) && value > 0 && value <= MAXIMUM_AMOUNT ? value : null
}

export function normalizeCompensation(compensation: ExtractedCompensation | null): OpportunitySalary | null {
  if (compensation === null) return null
  const minimum = validAmount(compensation.minimum)
  const maximum = validAmount(compensation.maximum)
  if (minimum === null && maximum === null) return parseSalarySummary(compensation.summary)
  const currency = normalizeCurrency(compensation.currency) ?? normalizeCurrency(compensation.summary)
  if (currency === null) return null
  const low = minimum !== null && maximum !== null ? Math.min(minimum, maximum) : minimum
  const high = minimum !== null && maximum !== null ? Math.max(minimum, maximum) : maximum
  return {
    minimum: low,
    maximum: high === low ? null : high,
    currency,
    period: normalizePayPeriod(compensation.period) ?? normalizePayPeriod(compensation.summary),
  }
}

const SALARY_CONTEXT = /\b(salary|salaries|compensation|base pay|pay range|pay band|remuneration|salaire|r[ée]mun[ée]ration|gehalt|verg[üu]tung|sueldo)\b/i

const SALARY_CONTEXT_EXCLUSIONS = /\b(payout|payments?|payroll|revenue|funding|raised|valuation|arr|budget|transactions?|processed|customers?|users?|market cap)\b/i

export function extractSalaryFromText(text: string | null): OpportunitySalary | null {
  if (!text) return null
  for (const line of text.split("\n").slice(0, 400)) {
    if (!SALARY_CONTEXT.test(line) || SALARY_CONTEXT_EXCLUSIONS.test(line) || !/\d/.test(line)) continue
    const parsed = parseSalarySummary(line)
    if (parsed !== null) return parsed
  }
  return null
}
