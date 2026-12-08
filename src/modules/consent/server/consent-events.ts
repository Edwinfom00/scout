import "server-only"
import type { ConsentChange, ConsentChangeSink } from "@/modules/consent/@types"

export const logConsentChange: ConsentChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

function recordIdOf(change: ConsentChange) {
  return change.type === "consent.ai_processing.decided" ? change.decisionId : change.acceptanceId
}

export function logConsentChangeFailure(change: ConsentChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "consent.change.delivery_failed",
      change: change.type,
      recordId: recordIdOf(change),
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
