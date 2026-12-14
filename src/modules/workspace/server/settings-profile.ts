import type { SignedInAccount } from "@/modules/identity/@types"
import type { ProfileOverview } from "@/modules/onboarding/@types"
import type { SettingsProfile } from "@/modules/workspace/@types"
import { initialsOf } from "@/modules/workspace/server/overview-profile"

function presentText(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function toSettingsProfile(account: SignedInAccount, profile: ProfileOverview): SettingsProfile {
  const facts = profile.current?.facts
  const role = facts?.experiences.find((experience) => experience.current) ?? null
  return {
    name: account.name,
    email: account.email,
    avatarImage: account.image ?? account.generatedAvatar,
    coverImage: account.coverImage,
    initials: initialsOf(account.name, account.email),
    headline: presentText(facts?.headline),
    currentRole: role ? { title: role.title, organization: role.organization } : null,
    location: presentText(role?.location),
  }
}
