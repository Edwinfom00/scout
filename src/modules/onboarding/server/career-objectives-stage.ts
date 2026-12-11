import "server-only";
import type { ProfileFacts } from "@/modules/professional-profile/@types";
import type { GeographicTargetContent } from "@/modules/geography/@types";
import type {
  CareerObjectivesError,
  CareerObjectivesStatus,
  CurrencyListResult,
} from "@/modules/targeting/@types";
import { CAREER_OBJECTIVES_LIMITS } from "@/modules/targeting/constants/objectives";
import {
  cleanTerm,
  uniqueTerms,
} from "@/modules/targeting/validators/term-text";
import { z } from "zod";
import { OBJECTIVES_ASSIST_LIMITS } from "@/modules/targeting/constants/objectives";
import type {
  CareerObjectivesStageError,
  CareerObjectivesStageView,
  CareerObjectivesSuggestions,
  CurrencyChoices,
} from "@/modules/onboarding/@types";

const SUGGESTED_TITLES = 6;

const SUGGESTED_SKILLS = 12;

export const TARGETING_TO_STAGE_ERRORS: Record<
  Exclude<CareerObjectivesError, "invalid_input">,
  Exclude<CareerObjectivesStageError, "invalid_input">
> = {
  unauthenticated: "unauthenticated",
  targeting_store_unavailable: "store_unavailable",
  currency_data_unavailable: "currency_data_unavailable",
};

export function toCareerObjectivesStageView(
  status: CareerObjectivesStatus,
): CareerObjectivesStageView {
  if (status.state === "not_confirmed")
    return { state: "not_confirmed", current: null };
  const record = status.current;
  return {
    state: "confirmed",
    current: {
      objectivesVersionId: record.id,
      version: record.version,
      objectives: record.objectives,
      contentHash: record.contentHash,
      confirmedAt: record.createdAt,
    },
  };
}

function suggestionTerms(
  values: readonly string[],
  maxLength: number,
  limit: number,
) {
  return uniqueTerms(
    values
      .map(cleanTerm)
      .filter((value) => value.length > 0 && value.length <= maxLength),
  ).slice(0, limit);
}

export function toCareerObjectivesSuggestions(
  facts: ProfileFacts | null,
): CareerObjectivesSuggestions {
  if (facts === null) return { titles: [], skills: [], organizations: [] };
  const roles = [...facts.experiences].sort(
    (a, b) =>
      Number(b.current) - Number(a.current) ||
      b.startMonth.localeCompare(a.startMonth),
  );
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
    organizations: currentEmployers(facts),
  };
}

const PRIORITY_ORDER = ["primary", "preferred", "acceptable"] as const;

function targetCountryCodes(target: GeographicTargetContent | null) {
  if (target === null) return [];
  const included = [...target.includes]
    .sort(
      (a, b) =>
        PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority),
    )
    .map((location) => location.place.countryCode);
  return [
    ...new Set([...included, ...(target.remote?.eligibleCountries ?? [])]),
  ].filter((code): code is string => code !== null);
}

const UNION_FLAGS: Record<string, string> = { EUR: "EU" };

export function flagCountryOf(record: {
  code: string;
  countryCodes: readonly string[];
}): string | null {
  const union = UNION_FLAGS[record.code];
  if (union) return union;
  const prefix = record.code.slice(0, 2);
  if (record.countryCodes.includes(prefix)) return prefix;
  return record.countryCodes[0] ?? null;
}

export function toCurrencyChoices(
  list: CurrencyListResult,
  target: GeographicTargetContent | null,
): CurrencyChoices {
  if (!list.ok) return { state: "unavailable", options: [], suggested: [] };
  const suggested = targetCountryCodes(target).flatMap((countryCode) =>
    list.value
      .filter((record) => record.countryCodes.includes(countryCode))
      .map((record) => record.code),
  );
  return {
    state: "available",
    options: list.value.map((record) => ({
      code: record.code,
      name: record.name,
      flag: flagCountryOf(record),
    })),
    suggested: [...new Set(suggested)],
  };
}

const assistInputSchema = z
  .object({
    language: z.enum(["en", "fr"]),
    exclude: z
      .object({
        titles: z.array(z.string()).max(200),
        industries: z.array(z.string()).max(60),
        skills: z.array(z.string()).max(60),
      })
      .strict(),
  })
  .strict();

export function toObjectivesAssistRequest(facts: ProfileFacts, input: unknown) {
  const parsed = assistInputSchema.safeParse(input);
  if (!parsed.success) return null;
  const roles = [...facts.experiences]
    .sort(
      (a, b) =>
        Number(b.current) - Number(a.current) ||
        b.startMonth.localeCompare(a.startMonth),
    )
    .slice(0, OBJECTIVES_ASSIST_LIMITS.profileRoles);
  return {
    headline: (facts.headline ?? "").slice(
      0,
      OBJECTIVES_ASSIST_LIMITS.headline,
    ),
    roles: roles.map((role) => ({
      title: role.title.slice(0, CAREER_OBJECTIVES_LIMITS.roleTitle),
      summary: (role.summary ?? "").slice(0, OBJECTIVES_ASSIST_LIMITS.summary),
      current: role.current,
    })),
    skills: suggestionTerms(
      facts.skills.map((skill) => skill.name),
      CAREER_OBJECTIVES_LIMITS.term,
      OBJECTIVES_ASSIST_LIMITS.profileSkills,
    ),
    education: facts.education
      .map((entry) =>
        [entry.qualification, entry.fieldOfStudy].filter(Boolean).join(", "),
      )
      .filter((value) => value.length > 0)
      .map((value) => value.slice(0, OBJECTIVES_ASSIST_LIMITS.headline))
      .slice(0, OBJECTIVES_ASSIST_LIMITS.profileRoles),
    language: parsed.data.language,
    exclude: {
      titles: parsed.data.exclude.titles.slice(
        0,
        CAREER_OBJECTIVES_LIMITS.roles * 9,
      ),
      industries: parsed.data.exclude.industries.slice(
        0,
        CAREER_OBJECTIVES_LIMITS.industries +
          CAREER_OBJECTIVES_LIMITS.excludedIndustries,
      ),
      skills: parsed.data.exclude.skills.slice(
        0,
        CAREER_OBJECTIVES_LIMITS.skills,
      ),
    },
  };
}

export function currentEmployers(facts: ProfileFacts | null) {
  if (facts === null) return [];
  return uniqueTerms(
    facts.experiences
      .filter((role) => role.current)
      .map((role) => cleanTerm(role.organization))
      .filter(
        (name) =>
          name.length > 0 &&
          name.length <= CAREER_OBJECTIVES_LIMITS.organization,
      ),
  );
}
