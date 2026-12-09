import "server-only"
import type { GeographyChange, GeographyChangeSink } from "@/modules/geography/@types"

export const logGeographyChange: GeographyChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logGeographyChangeFailure(change: GeographyChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "geography.change.delivery_failed",
      change: change.type,
      recordId: change.targetVersionId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}

export function logPlaceDataFailure(operation: "search" | "resolve", error: unknown) {
  console.error(
    JSON.stringify({
      type: "geography.place_data.failed",
      operation,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
