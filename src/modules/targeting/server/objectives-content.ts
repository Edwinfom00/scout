import "server-only";
import { createHash } from "node:crypto";
import type { CareerObjectivesContent } from "@/modules/targeting/@types";
import { CAREER_OBJECTIVES_SCHEMA_VERSION } from "@/modules/targeting/constants/objectives";
import type { CareerObjectivesOutput } from "@/modules/targeting/validators/career-objectives";

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [
          key,
          canonical((value as Record<string, unknown>)[key]),
        ]),
    );
  }
  return value;
}

export function toCareerObjectivesContent(
  input: CareerObjectivesOutput,
): CareerObjectivesContent {
  return {
    schemaVersion: CAREER_OBJECTIVES_SCHEMA_VERSION,
    roles: input.roles,
    employmentTypes: input.employmentTypes,
    industries: input.industries,
    skills: input.skills,
    compensation: input.compensation,
    exclusions: input.exclusions,
  };
}

export function computeCareerObjectivesHash(
  objectives: CareerObjectivesContent,
): string {
  return createHash("sha256")
    .update(JSON.stringify(canonical(objectives)), "utf8")
    .digest("hex");
}
