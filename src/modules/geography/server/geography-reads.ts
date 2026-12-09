import "server-only"
import type {
  GeographicTargetVersionRecord,
  GeographyGate,
} from "@/modules/geography/@types"
import { getGeographyService } from "@/modules/geography/server/geography"

export class GeographyStoreUnavailableError extends Error {
  constructor() {
    super("Geography store is unavailable")
    this.name = "GeographyStoreUnavailableError"
  }
}

export async function getGeographyGateForUser(
  userId: string,
): Promise<GeographyGate> {
  const gate = await getGeographyService().getGate(userId)
  if (!gate.ok) throw new GeographyStoreUnavailableError()
  return gate.value
}

export async function getConfirmedGeographicTargetForUser(
  userId: string,
): Promise<GeographicTargetVersionRecord | null> {
  const status = await getGeographyService().getStatus(userId)
  if (!status.ok) throw new GeographyStoreUnavailableError()
  return status.value.current
}

export async function getGeographicTargetVersionForUser(
  userId: string,
  targetVersionId: string,
): Promise<GeographicTargetVersionRecord | null> {
  const result = await getGeographyService().getVersion(
    userId,
    targetVersionId,
  )
  if (!result.ok) throw new GeographyStoreUnavailableError()
  return result.value
}
