import "server-only"
import type { ProfileFacts } from "@/modules/professional-profile/@types"
import type { GeographicTargetContent } from "@/modules/geography/@types"
import type {
  CareerObjectivesError,
  CareerObjectivesStatus,
  CurrencyListResult,
} from "@/modules/targeting/@types"
import { CAREER_OBJECTIVES_LIMITS } from "@/modules/targeting/constants/objectives"
import { cleanTerm, uniqueTerms } from "@/modules/targeting/validators/term-text"
import type {
  CareerObjectivesStageError,
  CareerObjectivesStageView,
  CareerObjectivesSuggestions,
  CurrencyChoices,
} from "@/modules/onboarding/@types"

const SUGGESTED_TITLES = 6

const SUGGESTED_SKILLS = 12

export const TARGETING_TO_STAGE_ERRORS: Record<
  Exclude<CareerObjectivesError, "invalid_input">,
  Exclude<CareerObjectivesStageError, "invalid_input">
> = {
  unauthenticated: "unauthenticated",
  targeting_store_unavailable: "store_unavailable",
  currency_data_unavailable: "currency_data_unavailable",
}

export function toCareerObjectivesStageView(status: CareerObjectivesStatus): CareerObjectivesStageView {
  if (status.state === "not_confirmed") return { state: "not_confirmed", current: null }
  const record = status.current
  return {
    state: "confirmed",
    current: {
      objectivesVersionId: record.id,
      version: record.version,
      objectives: record.objectives,
      contentHash: record.contentHash,
      confirmedAt: record.createdAt,
    },
  }
}

function suggestionTerms(values: readonly string[], maxLength: number, limit: number) {
  return uniqueTerms(values.map(cleanTerm).filter((value) => value.length > 0 && value.length <= maxLength)).slice(0, limit)
}

export function toCareerObjectivesSuggestions(facts: ProfileFacts | null): CareerObjectivesSuggestions {
  if (facts === null) return { titles: [], skills: [] }
  const roles = [...facts.experiences].sort((a, b) => Number(b.current) - Number(a.current) || b.startMonth.localeCompare(a.startMonth))
  return {
    titles: suggestionTerms(
      roles.map((role) => role.title),
      CAREER_OBJECTIVES_LIMITS.roleTitle,
      SUGGESTED_TITLES,
    ),
    skills: suggestionTerms(
      facts.skills.map((skill) => skill.name),
      CAREER_OBJECTIVES_LIMITS.term,
      SUGGESTED_SKILLS,
    ),
  }
}

const PRIORITY_ORDER = ["primary", "preferred", "acceptable"] as const

function targetCountryCodes(target: GeographicTargetContent | null) {
  if (target === null) return []
  const included = [...target.includes]
    .sort((a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority))
    .map((location) => location.place.countryCode)
  return [...new Set([...included, ...(target.remote?.eligibleCountries ?? [])])].filter(
    (code): code is string => code !== null,
  )
}

export function toCurrencyChoices(list: CurrencyListResult, target: GeographicTargetContent | null): CurrencyChoices {
  if (!list.ok) return { state: "unavailable", options: [], suggested: [] }
  const suggested = targetCountryCodes(target).flatMap((countryCode) =>
    list.value.filter((record) => record.countryCodes.includes(countryCode)).map((record) => record.code),
  )
  return {
    state: "available",
    options: list.value.map((record) => ({ code: record.code, name: record.name })),
    suggested: [...new Set(suggested)],
  }
}
