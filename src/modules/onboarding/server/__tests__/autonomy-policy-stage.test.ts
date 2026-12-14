import { describe, expect, it } from "vitest"
import type { ToolConnectionsStatus } from "@/modules/connections/@types"
import type { DelegationStatus, PolicyStatus } from "@/modules/delegation/@types"
import type { GeographyStatus } from "@/modules/geography/@types"
import type { ProfileStatus } from "@/modules/professional-profile/@types"
import type { CareerObjectivesStatus } from "@/modules/targeting/@types"
import type { TemplatesStatus } from "@/modules/templates/@types"
import { autonomyStateOf } from "@/modules/onboarding/server/autonomy-stage"
import { toolkitName, toPolicyContext, type PolicyContextSources } from "@/modules/onboarding/server/policy-context"

const createdAt = new Date("2026-12-01T00:00:00Z")

const PROFILE = {
  state: "confirmed",
  current: {
    id: "profile_1",
    sequence: 1,
    userId: "user_1",
    version: 4,
    verification: "user_confirmed",
    contentHash: "a".repeat(64),
    sessionId: null,
    createdAt,
    facts: {
      headline: "Product designer",
      summary: null,
      experiences: [{}, {}],
      education: [{}],
      skills: [{ name: "Figma", origin: "user" }],
      projects: [],
      languages: [],
      certifications: [],
      links: [],
    },
  },
} as unknown as ProfileStatus

const OBJECTIVES = {
  state: "confirmed",
  current: {
    version: 2,
    objectives: {
      schemaVersion: 1,
      roles: [{ id: "r", title: "Designer", alternativeTitles: [], seniority: ["senior"], priority: "primary" }],
      employmentTypes: ["full_time"],
      industries: [],
      skills: [],
      compensation: null,
      exclusions: { keywords: [], organizations: [], industries: [] },
    },
  },
} as unknown as CareerObjectivesStatus

const GEOGRAPHY = {
  state: "confirmed",
  current: {
    version: 1,
    target: {
      schemaVersion: 1,
      workArrangements: ["remote"],
      includes: [],
      excludes: [],
      remote: { eligibleCountries: ["FR"] },
      relocation: { stance: "unknown", countries: [] },
      workAuthorizations: [],
      unknownSponsorship: "review",
    },
  },
} as unknown as GeographyStatus

const CONNECTIONS = {
  state: "decided",
  catalogVersion: "1",
  tools: [
    { tool: { toolkit: "googlecalendar" }, latest: { decision: "skipped", access: [] }, resolved: true },
    { tool: { toolkit: "slack" }, latest: null, resolved: false },
  ],
} as unknown as ToolConnectionsStatus

const TEMPLATES = {
  state: "reviewed",
  catalogVersion: "1",
  templates: [
    {
      templateKey: "follow_up",
      purpose: "follow_up",
      reviewed: true,
      current: { version: 2, language: "en", allowedModes: ["copilot"], contentHash: "b".repeat(64) },
    },
  ],
} as unknown as TemplatesStatus

const SOURCES: PolicyContextSources = {
  holderName: "  Ada Lovelace ",
  aiConsent: "declined",
  profile: PROFILE,
  resumeGate: { state: "approved", approval: { resumeVersionId: "v", contentHash: "c".repeat(64), fileHash: "d".repeat(64), approvedAt: createdAt } },
  objectives: OBJECTIVES,
  geography: GEOGRAPHY,
  connections: CONNECTIONS,
  templates: TEMPLATES,
}

describe("toPolicyContext", () => {
  it("maps confirmed records into the delegation policy context", () => {
    const context = toPolicyContext(SOURCES)!
    expect(context.holder.name).toBe("Ada Lovelace")
    expect(context.aiProcessing).toBe("declined")
    expect(context.evidence).toMatchObject({ profileVersion: 4, experienceCount: 2, educationCount: 1, skills: ["Figma"] })
    expect(context.evidence.resume).toEqual({ contentHash: "c".repeat(64) })
    expect(context.geography.remoteCountries).toEqual(["FR"])
    expect(context.tools).toEqual([{ toolkit: "googlecalendar", name: "Google Calendar", decision: "skipped", access: [] }])
    expect(context.templates).toEqual([
      expect.objectContaining({ templateKey: "follow_up", name: "Application follow-up", version: 2 }),
    ])
  })

  it("is unavailable until every required record is confirmed", () => {
    expect(toPolicyContext({ ...SOURCES, templates: { ...TEMPLATES, state: "in_progress" } })).toBeNull()
    expect(toPolicyContext({ ...SOURCES, profile: { state: "not_confirmed", current: null } })).toBeNull()
    expect(toPolicyContext({ ...SOURCES, aiConsent: "not_decided" })).toBeNull()
  })

  it("names curated toolkits exactly and others from their slug", () => {
    expect(toolkitName("linkedin")).toBe("LinkedIn")
    expect(toolkitName("github")).toBe("GitHub")
    expect(toolkitName("google_drive")).toBe("Google Drive")
  })
})

describe("autonomyStateOf", () => {
  const set = { state: "set" } as DelegationStatus
  const reviewed = { state: "reviewed" } as TemplatesStatus
  const policy = (state: PolicyStatus["state"], previouslyApproved = false) => ({ state, previouslyApproved }) as PolicyStatus

  it("completes only with an approved current policy", () => {
    expect(autonomyStateOf(set, reviewed, policy("approved"))).toBe("policy_approved")
    expect(autonomyStateOf(set, reviewed, policy("generated"))).toBe("boundaries_set")
  })

  it("invalidates the stage when an earlier approval no longer applies", () => {
    expect(autonomyStateOf(set, reviewed, policy("outdated", true))).toBe("policy_invalidated")
    expect(autonomyStateOf({ state: "incomplete" } as DelegationStatus, reviewed, policy("unavailable", true))).toBe("policy_invalidated")
  })
})
