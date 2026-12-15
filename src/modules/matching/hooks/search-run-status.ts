import type { SearchRunRecord } from "@/modules/matching/@types";
import {
  ACTIVE_RUN_STATES,
  FOLLOW_UP_DELAY_MINUTES,
  FOLLOW_UP_POLL_INTERVAL_MS,
  SEARCH_POLL_INTERVAL_MS,
} from "@/modules/matching/constants/feed";

export const MAX_POLL_FAILURES = 5;

type RunState = Pick<SearchRunRecord, "state">;

export function isRunActive(run: RunState | null) {
  return (
    run !== null && (ACTIVE_RUN_STATES as readonly string[]).includes(run.state)
  );
}

export function shouldPoll(run: RunState | null, consecutiveFailures: number) {
  return isRunActive(run) && consecutiveFailures < MAX_POLL_FAILURES;
}

export function isWaitingAutomaticRun(run: Pick<SearchRunRecord, "state" | "trigger"> | null) {
  return run !== null && run.state === "queued" && (run.trigger === "follow_up" || run.trigger === "scheduled")
}

export function blocksNewSearch(run: Pick<SearchRunRecord, "state" | "trigger"> | null) {
  return isRunActive(run) && !isWaitingAutomaticRun(run)
}

export function pollDelayOf(run: Pick<SearchRunRecord, "state" | "trigger"> | null) {
  return isWaitingAutomaticRun(run) ? FOLLOW_UP_POLL_INTERVAL_MS : SEARCH_POLL_INTERVAL_MS
}

export function expectedStartOf(run: Pick<SearchRunRecord, "trigger" | "createdAt">) {
  return run.trigger === "follow_up" ? new Date(run.createdAt.getTime() + FOLLOW_UP_DELAY_MINUTES * 60_000) : run.createdAt
}

export function canCancel(run: RunState | null) {
  return isRunActive(run);
}

export function canResume(
  run: Pick<SearchRunRecord, "state" | "failure"> | null,
) {
  if (run === null) return false;
  return (
    run.state === "partial" ||
    run.state === "budget_paused" ||
    (run.state === "failed" && run.failure === "interrupted")
  );
}

export function expectsFollowUp(
  run: Pick<SearchRunRecord, "trigger" | "state" | "counters"> | null,
) {
  if (run === null || run.trigger !== "manual") return false;
  return (
    run.counters.sourcesDispatched > 0 &&
    run.state !== "cancelled" &&
    run.state !== "failed"
  );
}

export function splitExtraTerms(value: string, separator: RegExp) {
  return [
    ...new Set(
      value
        .split(separator)
        .map((term) => term.replace(/\s+/g, " ").trim())
        .filter(Boolean),
    ),
  ];
}
