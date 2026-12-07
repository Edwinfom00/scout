import "server-only"
import type { ConsentChange, ConsentChangeSink } from "@/modules/consent/@types"

export const logConsentChange: ConsentChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logConsentChangeFailure(change: ConsentChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "consent.change.delivery_failed",
      change: change.type,
      acceptanceId: change.acceptanceId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
