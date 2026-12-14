import "server-only";
import { getSignedInAccountOrRedirect } from "@/modules/identity/server/queries";
import { getOnboardingSettings } from "@/modules/onboarding/server/queries";
import type { Settings } from "@/modules/settings/@types";
import { toSettingsProfile } from "@/modules/settings/server/settings-profile";

export async function getSettings(): Promise<Settings> {
  const [account, onboarding] = await Promise.all([
    getSignedInAccountOrRedirect(),
    getOnboardingSettings(),
  ]);
  return {
    profile: toSettingsProfile(account, onboarding.profile),
    onboarding,
  };
}
