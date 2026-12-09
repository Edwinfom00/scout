import "server-only"
import type { GeographicTargetVersionRecord, GeographyResult, GeographySubject } from "@/modules/geography/@types"
import { getGeographyService } from "@/modules/geography/server/geography"

export function confirmGeographicTargetForSubject(
  subject: GeographySubject,
  input: unknown,
): Promise<GeographyResult<GeographicTargetVersionRecord>> {
  return getGeographyService().confirm(subject, input)
}
