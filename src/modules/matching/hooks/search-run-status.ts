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

export const SEARCH_RUN_STEPS = ["prepare", "sources", "scan", "analysis"] as const

export type SearchRunStep = (typeof SEARCH_RUN_STEPS)[number]

export type SearchRunStepStatus = "done" | "active" | "pending" | "skipped" | "stopped"

type StepInput = Pick<SearchRunRecord, "state" | "trigger" | "counters">

function reachedStepOf(run: StepInput): number {
  const { counters } = run
  if (counters.aiCalls + counters.aiCacheHits > 0) return 3
  if (counters.candidates > 0) return 2
  if (run.state === "queued") return 0
  return 1
}

export function searchRunStepsOf(run: StepInput): { step: SearchRunStep; status: SearchRunStepStatus }[] {
  const reached = reachedStepOf(run)
  const usedAnalysis = run.counters.aiCalls + run.counters.aiCacheHits > 0
  const succeeded = run.state === "completed" || run.state === "partial" || run.state === "budget_paused"
  const sourcesSkipped = run.trigger === "follow_up"
  return SEARCH_RUN_STEPS.map((step, index) => {
    if (step === "sources" && sourcesSkipped && reached >= index) return { step, status: "skipped" }
    if (isRunActive(run)) {
      if (index < reached) return { step, status: "done" }
      return { step, status: index === reached ? "active" : "pending" }
    }
    if (succeeded) {
      if (step === "analysis" && !usedAnalysis) return { step, status: "skipped" }
      return { step, status: "done" }
    }
    if (index < reached) return { step, status: "done" }
    return { step, status: index === reached ? "stopped" : "pending" }
  })
}
