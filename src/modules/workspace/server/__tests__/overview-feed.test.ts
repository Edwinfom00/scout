import { describe, expect, it } from "vitest"
import type { PersonaCatalog } from "@/modules/agent-persona/@types"
import { toOverviewFeedEvents, type FeedSources } from "@/modules/workspace/server/overview-feed"

const day = (value: number) => new Date(Date.UTC(2026, 11, value))

function sources(overrides: Partial<FeedSources> = {}): FeedSources {
  return {
    account: { name: "Edwin Fom", email: "edwin@example.com", avatarImage: "data:account", coverImage: null },
    profile: { state: "not_confirmed", current: null },
    objectives: { state: "not_confirmed", current: null },
    geography: { state: "not_confirmed", current: null },
    persona: { state: "not_confirmed", current: null },
    personaCatalog: { avatars: [], accentColors: [], defaults: { avatarKey: "x" } } as unknown as PersonaCatalog,
    agent: { state: "not_provisioned", agent: null, activation: null },
    delegation: null,
    policy: null,
    notice: undefined,
    agreement: undefined,
    aiConsent: { state: "not_decided", currentVersion: null, currentContentHash: null, decision: null } as unknown as FeedSources["aiConsent"],
    connections: { state: "not_decided", catalogVersion: "1", tools: [] },
    resumeGate: { state: "not_approved", approval: null } as unknown as FeedSources["resumeGate"],
    toolNameOf: (toolkit) => toolkit.toUpperCase(),
    ...overrides,
  }
}

describe("toOverviewFeedEvents", () => {
  it("shows nothing when no record is committed", () => {
    expect(toOverviewFeedEvents(sources())).toEqual([])
  })

  it("lists only committed records, newest first", () => {
    const events = toOverviewFeedEvents(
      sources({
        persona: { state: "confirmed", current: { displayName: "Nova", createdAt: day(2) } } as unknown as FeedSources["persona"],
        agent: { state: "ready", activation: { createdAt: day(9) } } as unknown as FeedSources["agent"],
        notice: { acceptance: { acceptedAt: day(1), documentVersion: "0.1.0" } } as unknown as FeedSources["notice"],
        delegation: { mode: { mode: "copilot", createdAt: day(6) } } as unknown as FeedSources["delegation"],
        connections: {
          state: "decided",
          catalogVersion: "1",
          tools: [
            { tool: { toolkit: "gmail" }, latest: { decision: "connected", createdAt: day(5) } },
            { tool: { toolkit: "slack" }, latest: { decision: "skipped", createdAt: day(5) } },
          ],
        } as unknown as FeedSources["connections"],
        objectives: {
          state: "confirmed",
          current: {
            createdAt: day(4),
            objectives: { roles: [{ title: "B", priority: "preferred" }, { title: "A", priority: "primary" }] },
          },
        } as unknown as FeedSources["objectives"],
      }),
    )

    expect(events.map((event) => event.kind)).toEqual([
      "agent_activated",
      "mode_selected",
      "tool_connected",
      "objectives_confirmed",
      "persona_confirmed",
      "notice_acknowledged",
    ])
    expect(events[2]).toEqual({ kind: "tool_connected", at: day(5), toolName: "GMAIL" })
    expect(events[3]).toMatchObject({ roles: ["A", "B"] })
  })

  it("does not claim an activation without a confirmed persona", () => {
    const events = toOverviewFeedEvents(
      sources({ agent: { state: "ready", activation: { createdAt: day(9) } } as unknown as FeedSources["agent"] }),
    )
    expect(events).toEqual([])
  })
})
