import { describe, expect, it } from "vitest"
import type { PersonaCatalog } from "@/modules/agent-persona/@types"
import { toOverviewAside } from "@/modules/workspace/server/overview-aside"
import type { FeedSources } from "@/modules/workspace/server/overview-feed"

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
    aiConsent: { decision: null } as unknown as FeedSources["aiConsent"],
    connections: { state: "not_decided", catalogVersion: "1", tools: [] },
    resumeGate: { state: "not_approved", approval: null },
    toolNameOf: (toolkit) => ({ gmail: "Gmail", github: "GitHub" })[toolkit] ?? toolkit,
    ...overrides,
  }
}

describe("toOverviewAside", () => {
  it("is empty without approvals or connections", () => {
    expect(toOverviewAside(sources())).toEqual({ tools: [], documents: [] })
  })

  it("lists connected tools by name with their access", () => {
    const aside = toOverviewAside(
      sources({
        connections: {
          state: "decided",
          catalogVersion: "1",
          tools: [
            { tool: { toolkit: "gmail" }, latest: { decision: "connected", access: ["read", "act"], createdAt: day(3) } },
            { tool: { toolkit: "slack" }, latest: { decision: "skipped", access: [], createdAt: day(3) } },
            { tool: { toolkit: "github" }, latest: { decision: "connected", access: ["read"], createdAt: day(2) } },
          ],
        } as unknown as FeedSources["connections"],
      }),
    )
    expect(aside.tools).toEqual([
      { toolkit: "github", name: "GitHub", access: ["read"], connectedAt: day(2) },
      { toolkit: "gmail", name: "Gmail", access: ["read", "act"], connectedAt: day(3) },
    ])
  })

  it("links approved documents and leaves out stale or revoked ones", () => {
    const approved = toOverviewAside(
      sources({
        resumeGate: { state: "approved", approval: { resumeVersionId: "r1", contentHash: "h", fileHash: "f", approvedAt: day(4) } },
        policy: { current: true, approval: { policyVersionId: "p1", policyVersion: 2, createdAt: day(5) } } as unknown as FeedSources["policy"],
        agreement: {
          acceptance: { documentVersion: "0.1.0-draft", documentStatus: "draft", acceptedAt: day(6), revocation: null },
        } as unknown as FeedSources["agreement"],
      }),
    )
    expect(approved.documents).toEqual([
      { kind: "resume", href: "/api/resume/versions/r1/preview", version: null, at: day(4), draft: false, opensInline: true },
      { kind: "policy", href: "/api/delegation/policies/p1", version: "2", at: day(5), draft: false, opensInline: false },
      { kind: "agreement", href: "/api/consent/agreements/0.1.0-draft", version: "0.1.0-draft", at: day(6), draft: true, opensInline: false },
    ])

    const stale = toOverviewAside(
      sources({
        resumeGate: { state: "invalidated", approval: { resumeVersionId: "r1", contentHash: "h", fileHash: "f", approvedAt: day(4) } },
        policy: { current: false, approval: { policyVersionId: "p1", policyVersion: 2, createdAt: day(5) } } as unknown as FeedSources["policy"],
        agreement: { acceptance: { documentVersion: "1", acceptedAt: day(6), revocation: {} } } as unknown as FeedSources["agreement"],
      }),
    )
    expect(stale.documents).toEqual([])
  })
})
