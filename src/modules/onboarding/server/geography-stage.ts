import "server-only"
import type { GeographyError, GeographyStatus } from "@/modules/geography/@types"
import { toGeographicFeatureCollection } from "@/modules/geography/server/target-geojson"
import type { GeographyStageError, GeographyStageView } from "@/modules/onboarding/@types"

export const GEOGRAPHY_TO_STAGE_ERRORS: Record<
  Exclude<GeographyError, "invalid_input">,
  Exclude<GeographyStageError, "invalid_input">
> = {
  unauthenticated: "unauthenticated",
  place_data_unavailable: "place_data_unavailable",
  geography_store_unavailable: "store_unavailable",
}

export function toGeographyStageView(status: GeographyStatus): GeographyStageView {
  if (status.state === "not_confirmed") return { state: "not_confirmed", current: null, features: null }
  const record = status.current
  return {
    state: "confirmed",
    current: {
      targetVersionId: record.id,
      version: record.version,
      target: record.target,
      placeDataVersion: record.placeDataVersion,
      contentHash: record.contentHash,
      confirmedAt: record.createdAt,
    },
    features: toGeographicFeatureCollection(record.target),
  }
}
