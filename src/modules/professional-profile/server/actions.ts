"use server"

import { getCurrentSession } from "@/modules/identity/server/queries"
import type { ProfileResult, ProfileVersionRecord } from "@/modules/professional-profile/@types"
import { toProfileSubject } from "@/modules/professional-profile/server/auth-contract"
import { getProfileService } from "@/modules/professional-profile/server/profile"

export async function confirmProfile(input: unknown): Promise<ProfileResult<ProfileVersionRecord>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getProfileService().confirm(toProfileSubject(session), input)
}
