import type { SignedInAccount } from "@/modules/identity/@types";
import type { ProfileOverview } from "@/modules/onboarding/@types";
import type { SettingsProfile } from "@/modules/settings/@types";

export function initialsOf(name: string, email: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 0
      ? words.slice(0, 2).map((word) => word[0])
      : [email[0] ?? "?"];
  return letters.join("").toUpperCase();
}

function presentText(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function toSettingsProfile(
  account: SignedInAccount,
  profile: ProfileOverview,
): SettingsProfile {
  const facts = profile.current?.facts;
  const role =
    facts?.experiences.find((experience) => experience.current) ?? null;
  return {
    name: account.name,
    email: account.email,
    avatarImage: account.image ?? account.generatedAvatar,
    coverImage: account.coverImage,
    initials: initialsOf(account.name, account.email),
    headline: presentText(facts?.headline),
    currentRole: role
      ? { title: role.title, organization: role.organization }
      : null,
    location: presentText(role?.location),
  };
}
