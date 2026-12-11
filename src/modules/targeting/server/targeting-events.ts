import "server-only"
import type { TargetingChange, TargetingChangeSink } from "@/modules/targeting/@types"

export const logTargetingChange: TargetingChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logTargetingChangeFailure(change: TargetingChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "targeting.change.delivery_failed",
      change: change.type,
      recordId: change.objectivesVersionId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}

export function logCurrencyDataFailure(error: unknown) {
  console.error(
    JSON.stringify({
      type: "targeting.currency_data.failed",
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}

export function logObjectivesAssistFailure(error: unknown) {
  console.error(
    JSON.stringify({
      type: "targeting.assist.failed",
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
