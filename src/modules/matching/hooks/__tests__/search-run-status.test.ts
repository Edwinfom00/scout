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
  searchRunStepsOf,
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

describe("search run steps", () => {
  const empty: SearchRunCounters = {
    candidates: 0,
    evaluated: 0,
    reused: 0,
    eligible: 0,
    review: 0,
    excluded: 0,
    newMatches: 0,
    aiCalls: 0,
    aiCacheHits: 0,
    aiInputTokens: 0,
    aiOutputTokens: 0,
    sourcesDue: 0,
    sourcesDispatched: 0,
    sourcesFresh: 0,
  }
  const statuses = (run: Parameters<typeof searchRunStepsOf>[0]) => searchRunStepsOf(run).map((entry) => entry.status)

  it("advances the active step as counters arrive", () => {
    expect(statuses({ state: "queued", trigger: "manual", counters: empty })).toEqual(["active", "pending", "pending", "pending"])
    expect(statuses({ state: "running", trigger: "manual", counters: empty })).toEqual(["done", "active", "pending", "pending"])
    expect(statuses({ state: "running", trigger: "manual", counters: { ...empty, candidates: 12 } })).toEqual(["done", "done", "active", "pending"])
    expect(statuses({ state: "running", trigger: "manual", counters: { ...empty, candidates: 12, aiCalls: 1 } })).toEqual(["done", "done", "done", "active"])
  })

  it("marks the analysis as skipped when a finished run used none", () => {
    expect(statuses({ state: "completed", trigger: "manual", counters: { ...empty, candidates: 4 } })).toEqual(["done", "done", "done", "skipped"])
  })

  it("skips the source refresh for a follow-up run", () => {
    expect(statuses({ state: "running", trigger: "follow_up", counters: { ...empty, candidates: 3 } })).toEqual(["done", "skipped", "active", "pending"])
  })

  it("shows where a failed or cancelled run stopped", () => {
    expect(statuses({ state: "cancelled", trigger: "manual", counters: { ...empty, candidates: 3 } })).toEqual(["done", "done", "stopped", "pending"])
  })
})
