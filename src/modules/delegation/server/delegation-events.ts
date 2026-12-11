import "server-only"
import type { DelegationChange, DelegationChangeSink } from "@/modules/delegation/@types"

export const logDelegationChange: DelegationChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logDelegationChangeFailure(change: DelegationChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "delegation.change.delivery_failed",
      change: change.type,
      recordId: change.recordId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
