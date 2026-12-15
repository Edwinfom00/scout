import { describe, expect, it } from "vitest"
import type { SearchRunCounters } from "@/modules/matching/@types"
import {
  blocksNewSearch,
  canCancel,
  canResume,
  expectedStartOf,
  expectsFollowUp,
  isWaitingAutomaticRun,
  MAX_POLL_FAILURES,
  pollDelayOf,
  shouldPoll,
  splitExtraTerms,
} from "@/modules/matching/hooks/search-run-status"

const counters = (sourcesDispatched: number) => ({ sourcesDispatched }) as SearchRunCounters

describe("search run status", () => {
  it("polls only while a run is queued or running", () => {
    expect(shouldPoll({ state: "queued" }, 0)).toBe(true)
    expect(shouldPoll({ state: "running" }, 0)).toBe(true)
    for (const state of ["completed", "partial", "failed", "cancelled", "budget_paused"] as const) {
      expect(shouldPoll({ state }, 0)).toBe(false)
    }
    expect(shouldPoll(null, 0)).toBe(false)
  })

  it("stops polling after repeated failures", () => {
    expect(shouldPoll({ state: "running" }, MAX_POLL_FAILURES - 1)).toBe(true)
    expect(shouldPoll({ state: "running" }, MAX_POLL_FAILURES)).toBe(false)
  })

  it("cancels only active runs and resumes only what the server resumes", () => {
    expect(canCancel({ state: "running" })).toBe(true)
    expect(canCancel({ state: "completed" })).toBe(false)
    expect(canResume({ state: "partial", failure: "candidate_limit_reached" })).toBe(true)
    expect(canResume({ state: "budget_paused", failure: "budget_exhausted" })).toBe(true)
    expect(canResume({ state: "failed", failure: "interrupted" })).toBe(true)
    expect(canResume({ state: "failed", failure: "dispatch_failed" })).toBe(false)
    expect(canResume({ state: "completed", failure: null })).toBe(false)
  })

  it("expects a follow-up only after a manual run that dispatched source syncs", () => {
    expect(expectsFollowUp({ trigger: "manual", state: "completed", counters: counters(2) })).toBe(true)
    expect(expectsFollowUp({ trigger: "manual", state: "completed", counters: counters(0) })).toBe(false)
    expect(expectsFollowUp({ trigger: "scheduled", state: "completed", counters: counters(2) })).toBe(false)
    expect(expectsFollowUp({ trigger: "manual", state: "cancelled", counters: counters(2) })).toBe(false)
  })

  it("splits extra terms on commas and lines without duplicates", () => {
    expect(splitExtraTerms(" rust ,  platform\nrust,, ", /[,\n]/)).toEqual(["rust", "platform"])
  })
})

describe("automatic runs waiting in the queue", () => {
  const createdAt = new Date("2026-12-15T09:39:26Z")

  it("never blocks a new search and polls slowly", () => {
    const followUp = { state: "queued" as const, trigger: "follow_up" as const }
    expect(isWaitingAutomaticRun(followUp)).toBe(true)
    expect(blocksNewSearch(followUp)).toBe(false)
    expect(pollDelayOf(followUp)).toBe(30_000)
    expect(blocksNewSearch({ state: "queued", trigger: "manual" })).toBe(true)
    expect(blocksNewSearch({ state: "running", trigger: "follow_up" })).toBe(true)
    expect(pollDelayOf({ state: "running", trigger: "manual" })).toBe(2_000)
  })

  it("expects a follow-up to start ten minutes after it was scheduled", () => {
    expect(expectedStartOf({ trigger: "follow_up", createdAt }).toISOString()).toBe("2026-12-15T09:49:26.000Z")
    expect(expectedStartOf({ trigger: "manual", createdAt })).toBe(createdAt)
  })
})
