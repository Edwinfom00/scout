import "server-only";
import type {
  CareerFit,
  CareerFitConcern,
  CareerFitCondition,
  CareerFitExclusion,
  CareerFitReason,
  CareerObjectivesContent,
  CompensationExpectation,
  OpportunityCompensation,
  OpportunityRole,
  PayPeriod,
  RolePriority,
  RoleTarget,
} from "@/modules/targeting/@types";
import {
  CAREER_FIT_RULE_VERSION,
  MONTHS_PER_YEAR,
  ROLE_PRIORITIES,
} from "@/modules/targeting/constants/objectives";
import {
  containsPhrase,
  foldTerm,
} from "@/modules/targeting/validators/term-text";

type CompensationCheck =
  | {
      kind: "comparable";
      offeredTop: number;
      minimum: number;
      target: number | null;
    }
  | { kind: "unpublished" }
  | { kind: "incomparable" };

const PERIODS_PER_YEAR: Partial<Record<PayPeriod, number>> = {
  year: 1,
  month: MONTHS_PER_YEAR,
};

function convert(
  amount: number,
  from: PayPeriod,
  to: PayPeriod,
): number | null {
  if (from === to) return amount;
  const fromPerYear = PERIODS_PER_YEAR[from];
  const toPerYear = PERIODS_PER_YEAR[to];
  if (fromPerYear === undefined || toPerYear === undefined) return null;
  return (amount * fromPerYear) / toPerYear;
}

function checkCompensation(
  expected: CompensationExpectation,
  offered: OpportunityCompensation | null,
): CompensationCheck {
  const offeredTop = offered?.maximum ?? offered?.minimum ?? null;
  if (offered === null || offeredTop === null) return { kind: "unpublished" };
  if (offered.currency.toUpperCase() !== expected.currency)
    return { kind: "incomparable" };
  const minimum = convert(expected.minimum, expected.period, offered.period);
  if (minimum === null) return { kind: "incomparable" };
  const target =
    expected.target === null
      ? null
      : convert(expected.target, expected.period, offered.period);
  return { kind: "comparable", offeredTop, minimum, target };
}

function matchingRoles(roles: readonly RoleTarget[], foldedTitle: string) {
  return roles.filter((role) =>
    [role.title, ...role.alternativeTitles].some((title) =>
      containsPhrase(foldedTitle, title),
    ),
  );
}

function bestPriority(roles: readonly RoleTarget[]): RolePriority | null {
  return (
    ROLE_PRIORITIES.find((priority) =>
      roles.some((role) => role.priority === priority),
    ) ?? null
  );
}

export function evaluateCareerFit(
  objectives: CareerObjectivesContent,
  opportunity: OpportunityRole,
): CareerFit {
  const reasons: CareerFitReason[] = [];
  const reviewConditions: CareerFitCondition[] = [];
  const concerns: CareerFitConcern[] = [];
  const exclusions: CareerFitExclusion[] = [];
  const foldedTitle = foldTerm(opportunity.title);
  const foldedIndustries = new Set(opportunity.industries.map(foldTerm));

  if (
    opportunity.organization !== null &&
    objectives.exclusions.organizations.some(
      (name) => foldTerm(name) === foldTerm(opportunity.organization ?? ""),
    )
  ) {
    exclusions.push("organization_excluded");
  }
  if (
    objectives.exclusions.keywords.some((keyword) =>
      containsPhrase(foldedTitle, keyword),
    )
  ) {
    exclusions.push("keyword_excluded");
  }
  if (
    objectives.exclusions.industries.some((industry) =>
      foldedIndustries.has(foldTerm(industry)),
    )
  ) {
    exclusions.push("industry_excluded");
  }

  const matched = matchingRoles(objectives.roles, foldedTitle);
  if (matched.length > 0) reasons.push("title_match");
  else reviewConditions.push("title_unmatched");

  const considered = matched.length > 0 ? matched : objectives.roles;
  const seniority = opportunity.seniority;
  if (seniority === null) concerns.push("seniority_unknown");
  else if (considered.some((role) => role.seniority.includes(seniority)))
    reasons.push("seniority_match");
  else exclusions.push("seniority_mismatch");

  if (opportunity.employmentType === null) concerns.push("employment_unknown");
  else if (objectives.employmentTypes.includes(opportunity.employmentType))
    reasons.push("employment_match");
  else exclusions.push("employment_mismatch");

  if (
    objectives.industries.some((industry) =>
      foldedIndustries.has(foldTerm(industry)),
    )
  )
    reasons.push("industry_match");

  const expected = objectives.compensation;
  if (expected !== null) {
    const check = checkCompensation(expected, opportunity.compensation);
    if (check.kind === "unpublished") {
      if (expected.unpublished === "exclude")
        exclusions.push("compensation_unpublished");
      else reviewConditions.push("compensation_unpublished");
    } else if (check.kind === "incomparable") {
      reviewConditions.push("compensation_incomparable");
    } else if (check.offeredTop < check.minimum) {
      exclusions.push("compensation_below_minimum");
    } else {
      reasons.push("compensation_meets_minimum");
      if (check.target !== null && check.offeredTop < check.target)
        concerns.push("compensation_below_target");
    }
  }

  const outcome =
    exclusions.length > 0
      ? "excluded"
      : reviewConditions.length > 0
        ? "review"
        : "eligible";

  return {
    ruleVersion: CAREER_FIT_RULE_VERSION,
    outcome,
    reasons,
    reviewConditions,
    concerns,
    exclusions,
    matchedRoleIds: matched.map((role) => role.id),
    priority: bestPriority(matched),
  };
}
