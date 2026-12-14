import type { EditableOnboardingStage, OnboardingOverview } from "@/modules/onboarding/@types"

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

export type SettingsStage = EditableOnboardingStage
