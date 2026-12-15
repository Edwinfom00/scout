import type {
  SourceEligibility,
  SourceHealth,
  SourceOutcome,
  SourceRegistration,
} from "@/modules/discovery/@types";
import {
  SOURCE_POLICY_VERSION,
  SOURCE_SCHEDULE_POLICY,
} from "@/modules/discovery/constants/sources";

export type SourcePolicyContext = {
  now: Date;
  allowUnreviewed: boolean;
};

export function evaluateEligibility(
  source: SourceRegistration,
  context: SourcePolicyContext,
): SourceEligibility {
  if (!source.enabled) return { eligible: false, reason: "disabled" };
  if (source.review === "rejected" || source.review === "expired")
    return { eligible: false, reason: "review_rejected" };
  if (source.review !== "approved" && !context.allowUnreviewed)
    return { eligible: false, reason: "review_not_approved" };
  if (source.policyVersion !== SOURCE_POLICY_VERSION)
    return { eligible: false, reason: "policy_outdated" };
  if (source.health === "paused") return { eligible: false, reason: "paused" };
  if (
    source.circuitOpenUntil !== null &&
    source.circuitOpenUntil.getTime() > context.now.getTime()
  ) {
    return { eligible: false, reason: "circuit_open" };
  }
  return { eligible: true };
}

export type HealthTransition = {
  health: SourceHealth;
  consecutiveFailures: number;
  circuitOpenUntil: Date | null;
};

const PAUSING_OUTCOMES: readonly SourceOutcome[] = [
  "not_found",
  "policy_blocked",
];

export function nextHealth(
  current: Pick<SourceRegistration, "consecutiveFailures">,
  outcome: SourceOutcome,
  now: Date,
  policy = SOURCE_SCHEDULE_POLICY,
): HealthTransition {
  if (outcome === "success")
    return {
      health: "healthy",
      consecutiveFailures: 0,
      circuitOpenUntil: null,
    };
  if (outcome === "partial")
    return {
      health: "degraded",
      consecutiveFailures: 0,
      circuitOpenUntil: null,
    };
  if (PAUSING_OUTCOMES.includes(outcome)) {
    return {
      health: "paused",
      consecutiveFailures: current.consecutiveFailures + 1,
      circuitOpenUntil: null,
    };
  }
  const failures = current.consecutiveFailures + 1;
  if (failures >= policy.failureThresholdForCircuit) {
    return {
      health: "circuit_open",
      consecutiveFailures: failures,
      circuitOpenUntil: new Date(
        now.getTime() + policy.circuitOpenMinutes * 60_000,
      ),
    };
  }
  return {
    health: "degraded",
    consecutiveFailures: failures,
    circuitOpenUntil: null,
  };
}

export function isRetryableOutcome(outcome: SourceOutcome): boolean {
  return (
    outcome === "retryable" ||
    outcome === "rate_limited" ||
    outcome === "unavailable"
  );
}

export function sourceIdFor(entry: {
  adapterKey: string;
  boardToken: string;
  instance: string;
}): string {
  const token =
    entry.instance === "global"
      ? entry.boardToken
      : `${entry.boardToken}.${entry.instance}`;
  return `ats:${entry.adapterKey}:${token}`;
}
