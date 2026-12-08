import "server-only"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type { ProfileResult, ProfileStatus } from "@/modules/professional-profile/@types"
import { toProfileSubject } from "@/modules/professional-profile/server/auth-contract"
import { getProfileService } from "@/modules/professional-profile/server/profile"

export async function getMyProfileStatus(): Promise<ProfileResult<ProfileStatus>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getProfileService().getStatus(toProfileSubject(session).userId)
}
