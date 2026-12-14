import type { DelegationMode } from "@/modules/delegation/@types"
import type { WorkArrangement } from "@/modules/geography/@types"
import type { AgentState } from "@/modules/identity/@types"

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
  initials: string
  headline: string | null
  currentRole: { title: string; organization: string } | null
  location: string | null
  focus: OverviewSearchFocus
  agent: OverviewAgent | null
}
