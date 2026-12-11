import { z } from "zod";
import type {
  CareerObjectivesIssue,
  CareerObjectivesIssues,
} from "@/modules/targeting/@types";
import {
  CAREER_OBJECTIVES_ISSUES,
  CAREER_OBJECTIVES_LIMITS,
  CAREER_OBJECTIVES_SECTIONS,
  PAY_PERIODS,
  ROLE_PRIORITIES,
  SENIORITY_LEVELS,
  TARGET_EMPLOYMENT_TYPES,
  UNPUBLISHED_PAY_HANDLING,
} from "@/modules/targeting/constants/objectives";
import {
  cleanTerm,
  containsPhrase,
  foldTerm,
  uniqueTerms,
} from "@/modules/targeting/validators/term-text";

const LIMITS = CAREER_OBJECTIVES_LIMITS;

function issue(code: CareerObjectivesIssue) {
  return { message: code };
}

function sortedByCatalog<T extends string>(catalog: readonly T[]) {
  return (values: readonly T[]) =>
    catalog.filter((value) => values.includes(value));
}

function text(maxLength: number) {
  return z
    .string(issue("required"))
    .transform(cleanTerm)
    .pipe(
      z.string().min(1, issue("required")).max(maxLength, issue("too_long")),
    );
}

function termList(max: number, maxLength: number = LIMITS.term) {
  return z
    .array(text(maxLength), issue("required"))
    .max(max, issue("too_many"))
    .transform(uniqueTerms);
}

const amount = z
  .number(issue("invalid_value"))
  .refine(Number.isFinite, issue("invalid_value"))
  .refine(
    (value) => value >= LIMITS.amountMin && value <= LIMITS.amountMax,
    issue("amount_out_of_range"),
  )
  .transform(
    (value) =>
      Math.round(value * 10 ** LIMITS.amountDecimals) /
      10 ** LIMITS.amountDecimals,
  );

const roleTargetSchema = z
  .object({
    id: z.uuid(issue("required")),
    title: text(LIMITS.roleTitle),
    alternativeTitles: termList(LIMITS.alternativeTitles, LIMITS.roleTitle),
    seniority: z
      .array(
        z.enum(SENIORITY_LEVELS, issue("invalid_value")),
        issue("seniority_required"),
      )
      .min(1, issue("seniority_required"))
      .transform(sortedByCatalog(SENIORITY_LEVELS)),
    priority: z.enum(ROLE_PRIORITIES, issue("invalid_value")),
  })
  .strict();

const compensationSchema = z
  .object({
    currency: z
      .string(issue("required"))
      .transform((value) => value.trim().toUpperCase())
      .pipe(
        z
          .string()
          .refine(
            (value) => /^[A-Z]{3}$/.test(value),
            issue("unknown_currency"),
          ),
      ),
    period: z.enum(PAY_PERIODS, issue("invalid_value")),
    minimum: amount,
    target: amount.nullable(),
    unpublished: z.enum(UNPUBLISHED_PAY_HANDLING, issue("invalid_value")),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.target !== null && value.target < value.minimum) {
      context.addIssue({
        code: "custom",
        path: ["target"],
        message: "range_inverted",
      });
    }
  });

export const careerObjectivesInputSchema = z
  .object({
    roles: z
      .array(roleTargetSchema, issue("roles_required"))
      .min(1, issue("roles_required"))
      .max(LIMITS.roles, issue("too_many")),
    employmentTypes: z
      .array(
        z.enum(TARGET_EMPLOYMENT_TYPES, issue("invalid_value")),
        issue("employment_required"),
      )
      .min(1, issue("employment_required"))
      .transform(sortedByCatalog(TARGET_EMPLOYMENT_TYPES)),
    industries: termList(LIMITS.industries),
    skills: termList(LIMITS.skills),
    compensation: compensationSchema.nullable(),
    exclusions: z
      .object({
        keywords: termList(LIMITS.excludedKeywords),
        organizations: termList(
          LIMITS.excludedOrganizations,
          LIMITS.organization,
        ),
        industries: termList(LIMITS.excludedIndustries),
      })
      .strict(),
  })
  .strict()
  .superRefine((value, context) => {
    const titles = new Map<string, number>();
    value.roles.forEach((role, index) => {
      const key = foldTerm(role.title);
      if (titles.has(key)) {
        context.addIssue({
          code: "custom",
          path: ["roles", index, "title"],
          message: "duplicate_role",
        });
      } else {
        titles.set(key, index);
      }
    });

    const wantedIndustries = new Set(value.industries.map(foldTerm));
    value.exclusions.industries.forEach((industry, index) => {
      if (wantedIndustries.has(foldTerm(industry))) {
        context.addIssue({
          code: "custom",
          path: ["exclusions", "industries", index],
          message: "conflicting_term",
        });
      }
    });

    const wantedTitles = value.roles
      .flatMap((role) => [role.title, ...role.alternativeTitles])
      .map(foldTerm);
    value.exclusions.keywords.forEach((keyword, index) => {
      if (wantedTitles.some((title) => containsPhrase(title, keyword))) {
        context.addIssue({
          code: "custom",
          path: ["exclusions", "keywords", index],
          message: "conflicting_term",
        });
      }
    });
  });

export type CareerObjectivesInput = z.input<typeof careerObjectivesInputSchema>;

export type CareerObjectivesOutput = z.output<
  typeof careerObjectivesInputSchema
>;

function isSection(value: unknown) {
  return (
    typeof value === "string" &&
    (CAREER_OBJECTIVES_SECTIONS as readonly string[]).includes(value)
  );
}

function isIssue(value: string): value is CareerObjectivesIssue {
  return (CAREER_OBJECTIVES_ISSUES as readonly string[]).includes(value);
}

export function toCareerObjectivesIssues(
  error: z.ZodError,
): CareerObjectivesIssues {
  const issues: CareerObjectivesIssues = {};
  for (const { path, message } of error.issues) {
    const key = path.length === 0 ? "objectives" : path.map(String).join(".");
    if (path.length > 0 && !isSection(path[0])) {
      issues[key] ??= "invalid_value";
      continue;
    }
    issues[key] ??= isIssue(message) ? message : "invalid_value";
  }
  return issues;
}
