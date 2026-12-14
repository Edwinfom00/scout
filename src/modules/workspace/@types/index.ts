import type { ConnectionAccess } from "@/modules/connections/@types"
import type { DelegationMode } from "@/modules/delegation/@types"
import type { WorkArrangement } from "@/modules/geography/@types"
import type { AgentState } from "@/modules/identity/@types"
import type { OnboardingOverview, ToolConnectionsStageOverview } from "@/modules/onboarding/@types"

export type OverviewAccent = { light: string; dark: string }

export type OverviewAgent = {
  name: string
  avatarImage: string
  accent: OverviewAccent | null
  state: AgentState
  mode: DelegationMode | null
}

export type OverviewSearchFocus = {
  roles: readonly string[]
  places: readonly string[]
  arrangements: readonly WorkArrangement[]
  skillCount: number
}

export type OverviewProfile = {
  name: string
  avatarImage: string
  coverImage: string | null
  initials: string
  headline: string | null
  currentRole: { title: string; organization: string } | null
  location: string | null
  focus: OverviewSearchFocus
  agent: OverviewAgent | null
}

export type OverviewFeedEvent =
  | { kind: "agent_activated"; at: Date; agentName: string }
  | { kind: "agreement_accepted"; at: Date; version: string }
  | { kind: "policy_approved"; at: Date; version: number }
  | { kind: "mode_selected"; at: Date; mode: DelegationMode }
  | { kind: "tool_connected"; at: Date; toolName: string }
  | { kind: "resume_approved"; at: Date }
  | { kind: "geography_confirmed"; at: Date; places: readonly string[] }
  | { kind: "objectives_confirmed"; at: Date; roles: readonly string[] }
  | { kind: "profile_confirmed"; at: Date; version: number; experienceCount: number; skillCount: number }
  | { kind: "persona_confirmed"; at: Date; agentName: string }
  | { kind: "ai_consent_decided"; at: Date; decision: "granted" | "declined" }
  | { kind: "notice_acknowledged"; at: Date; version: string }

export type OverviewFeedKind = OverviewFeedEvent["kind"]

export type OverviewFeed = {
  profile: OverviewProfile
  events: readonly OverviewFeedEvent[]
}

export type OverviewTool = {
  toolkit: string
  name: string
  access: readonly ConnectionAccess[]
  connectedAt: Date
}

export type OverviewDocumentKind = "resume" | "policy" | "agreement"

export type OverviewDocument = {
  kind: OverviewDocumentKind
  href: string
  version: string | null
  at: Date
  draft: boolean
  opensInline: boolean
}

export type OverviewAside = {
  tools: readonly OverviewTool[]
  documents: readonly OverviewDocument[]
}

export type OverviewConnections = {
  stage: ToolConnectionsStageOverview
  agentName: string
  avatarImage: string | null
  accent: OverviewAccent | null
}

export type SettingsProfile = {
  name: string
  email: string
  avatarImage: string
  coverImage: string | null
  initials: string
  headline: string | null
  currentRole: { title: string; organization: string } | null
  location: string | null
}

export type Settings = {
  profile: SettingsProfile
  onboarding: OnboardingOverview
}
