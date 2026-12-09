"use server"

import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  GeographicTargetVersionRecord,
  GeographyResult,
} from "@/modules/geography/@types"
import { toGeographySubject } from "@/modules/geography/server/auth-contract"
import { getGeographyService } from "@/modules/geography/server/geography"

export async function confirmGeographicTarget(
  input: unknown,
): Promise<GeographyResult<GeographicTargetVersionRecord>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getGeographyService().confirm(toGeographySubject(session), input)
}
