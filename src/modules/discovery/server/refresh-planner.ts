import type {
  RefreshPlan,
  SourceRegistration,
} from "@/modules/discovery/@types";
import { SOURCE_SCHEDULE_POLICY } from "@/modules/discovery/constants/sources";
import {
  evaluateEligibility,
  type SourcePolicyContext,
} from "@/modules/discovery/server/source-policy";

export type RefreshPlanOptions = SourcePolicyContext & {
  maxSources: number;
  force: boolean;
  refreshIntervalHours?: number;
};

function lastSuccess(source: SourceRegistration) {
  return source.lastSuccessAt?.getTime() ?? 0;
}

export function planRefresh(
  sources: readonly SourceRegistration[],
  options: RefreshPlanOptions,
): RefreshPlan {
  const interval =
    (options.refreshIntervalHours ??
      SOURCE_SCHEDULE_POLICY.refreshIntervalHours) *
    60 *
    60 *
    1000;
  const freshAfter = options.now.getTime() - interval;
  const ineligible: {
    sourceId: string;
    reason: Exclude<
      ReturnType<typeof evaluateEligibility>,
      { eligible: true }
    >["reason"];
  }[] = [];
  const fresh: string[] = [];
  const candidates: SourceRegistration[] = [];

  for (const source of sources) {
    const eligibility = evaluateEligibility(source, options);
    if (!eligibility.eligible) {
      ineligible.push({ sourceId: source.id, reason: eligibility.reason });
      continue;
    }
    if (!options.force && lastSuccess(source) > freshAfter) {
      fresh.push(source.id);
      continue;
    }
    candidates.push(source);
  }

  candidates.sort(
    (a, b) =>
      a.priority - b.priority ||
      lastSuccess(a) - lastSuccess(b) ||
      a.id.localeCompare(b.id),
  );
  const due = candidates
    .slice(0, options.maxSources)
    .map((source) => source.id);
  const deferred = candidates
    .slice(options.maxSources)
    .map((source) => source.id);
  return { due, fresh, ineligible, deferred };
}

export function syncWindowKey(
  sourceId: string,
  now: Date,
  refreshIntervalHours = SOURCE_SCHEDULE_POLICY.refreshIntervalHours,
): string {
  const window = Math.floor(
    now.getTime() / (refreshIntervalHours * 60 * 60 * 1000),
  );
  return `sync:${sourceId}:${window}`;
}
