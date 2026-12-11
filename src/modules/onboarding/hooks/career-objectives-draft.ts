import type {
  CareerObjectivesContent,
  CareerObjectivesIssue,
  CareerObjectivesIssues,
  PayPeriod,
  RolePriority,
  SeniorityLevel,
  TargetEmploymentType,
  UnpublishedPayHandling,
} from "@/modules/targeting/@types";
import {
  CAREER_OBJECTIVES_LIMITS,
  SENIORITY_LEVELS,
  TARGET_EMPLOYMENT_TYPES,
} from "@/modules/targeting/constants/objectives";
import type { CareerObjectivesInput } from "@/modules/targeting/validators/career-objectives";
import { foldTerm } from "@/modules/targeting/validators/term-text";
import { CAREER_OBJECTIVES_DRAFT_DEFAULTS } from "@/modules/onboarding/constants/career-objectives";

export type DraftRole = {
  id: string;
  title: string;
  alternativeTitles: string[];
  seniority: SeniorityLevel[];
  priority: RolePriority;
};

export type DraftCompensation = {
  currency: string;
  period: PayPeriod;
  minimum: string;
  target: string;
  unpublished: UnpublishedPayHandling;
};

export type CareerObjectivesDraftValues = {
  roles: DraftRole[];
  employmentTypes: TargetEmploymentType[];
  industries: string[];
  skills: string[];
  compensationEnabled: boolean;
  compensation: DraftCompensation;
  exclusions: {
    keywords: string[];
    organizations: string[];
    industries: string[];
  };
};

export function emptyCompensation(currency: string): DraftCompensation {
  return {
    currency,
    period: CAREER_OBJECTIVES_DRAFT_DEFAULTS.period,
    minimum: "",
    target: "",
    unpublished: CAREER_OBJECTIVES_DRAFT_DEFAULTS.unpublished,
  };
}

export function createRole(id: string, title = ""): DraftRole {
  return {
    id,
    title,
    alternativeTitles: [],
    seniority: [],
    priority: CAREER_OBJECTIVES_DRAFT_DEFAULTS.priority,
  };
}

export function draftFromObjectives(
  objectives: CareerObjectivesContent | null,
  defaultCurrency: string,
): CareerObjectivesDraftValues {
  const compensation = objectives?.compensation ?? null;
  return {
    roles: (objectives?.roles ?? []).map((role) => ({
      id: role.id,
      title: role.title,
      alternativeTitles: [...role.alternativeTitles],
      seniority: [...role.seniority],
      priority: role.priority,
    })),
    employmentTypes: objectives
      ? [...objectives.employmentTypes]
      : [...CAREER_OBJECTIVES_DRAFT_DEFAULTS.employmentTypes],
    industries: [...(objectives?.industries ?? [])],
    skills: [...(objectives?.skills ?? [])],
    compensationEnabled: compensation !== null,
    compensation: compensation
      ? {
          currency: compensation.currency,
          period: compensation.period,
          minimum: String(compensation.minimum),
          target:
            compensation.target === null ? "" : String(compensation.target),
          unpublished: compensation.unpublished,
        }
      : emptyCompensation(defaultCurrency),
    exclusions: {
      keywords: [...(objectives?.exclusions.keywords ?? [])],
      organizations: [...(objectives?.exclusions.organizations ?? [])],
      industries: [...(objectives?.exclusions.industries ?? [])],
    },
  };
}

export function parseAmount(value: string): number | null {
  const compact = value.replace(/[\s  '’]/gu, "");
  if (compact === "") return null;
  if (!/^\d[\d.,]*$/u.test(compact)) return Number.NaN;
  const normalized = compact
    .replace(/[.,](?=\d{3}(?:[.,]|$))/gu, "")
    .replace(",", ".");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

export function toCareerObjectivesInput(
  values: CareerObjectivesDraftValues,
): CareerObjectivesInput {
  const minimum = parseAmount(values.compensation.minimum);
  return {
    roles: values.roles.map((role) => ({
      id: role.id,
      title: role.title,
      alternativeTitles: role.alternativeTitles,
      seniority: role.seniority,
      priority: role.priority,
    })),
    employmentTypes: values.employmentTypes,
    industries: values.industries,
    skills: values.skills,
    compensation: values.compensationEnabled
      ? {
          currency: values.compensation.currency,
          period: values.compensation.period,
          minimum: minimum ?? Number.NaN,
          target: parseAmount(values.compensation.target),
          unpublished: values.compensation.unpublished,
        }
      : null,
    exclusions: values.exclusions,
  };
}

export function toggleOrdered<T extends string>(
  catalog: readonly T[],
  values: readonly T[],
  value: T,
): T[] {
  const next = values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
  return catalog.filter((item) => next.includes(item));
}

export function toggleSeniority(
  values: readonly SeniorityLevel[],
  value: SeniorityLevel,
) {
  return toggleOrdered(SENIORITY_LEVELS, values, value);
}

export function toggleEmployment(
  values: readonly TargetEmploymentType[],
  value: TargetEmploymentType,
) {
  return toggleOrdered(TARGET_EMPLOYMENT_TYPES, values, value);
}

export function hasRoleTitle(
  values: CareerObjectivesDraftValues,
  title: string,
) {
  const folded = foldTerm(title);
  return values.roles.some((role) => foldTerm(role.title) === folded);
}

export function canAddRole(values: CareerObjectivesDraftValues) {
  return values.roles.length < CAREER_OBJECTIVES_LIMITS.roles;
}

export function addTerm(values: readonly string[], term: string, max: number) {
  if (
    values.length >= max ||
    values.some((value) => foldTerm(value) === foldTerm(term))
  )
    return [...values];
  return [...values, term];
}

export function issueAt(
  issues: CareerObjectivesIssues,
  path: string,
): CareerObjectivesIssue | null {
  return issues[path] ?? null;
}

export function issueWithin(
  issues: CareerObjectivesIssues,
  path: string,
): CareerObjectivesIssue | null {
  const entry = Object.entries(issues).find(
    ([key]) => key === path || key.startsWith(`${path}.`),
  );
  return entry ? entry[1] : null;
}

export function roleIssuePath(
  values: CareerObjectivesDraftValues,
  roleId: string,
  field: string,
) {
  return `roles.${values.roles.findIndex((role) => role.id === roleId)}.${field}`;
}
