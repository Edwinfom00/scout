import "server-only"
import type { ProfileVersionRecord } from "@/modules/professional-profile/@types"
import { getProfileService } from "@/modules/professional-profile/server/profile"

export class ProfileStoreUnavailableError extends Error {
  constructor() {
    super("Professional profile store is unavailable")
    this.name = "ProfileStoreUnavailableError"
  }
}

export async function getConfirmedProfileForUser(userId: string): Promise<ProfileVersionRecord | null> {
  const status = await getProfileService().getStatus(userId)
  if (!status.ok) throw new ProfileStoreUnavailableError()
  return status.value.current
}

export async function getProfileVersionForUser(
  userId: string,
  profileVersionId: string,
): Promise<ProfileVersionRecord | null> {
  const result = await getProfileService().getVersion(userId, profileVersionId)
  if (!result.ok) throw new ProfileStoreUnavailableError()
  return result.value
}
