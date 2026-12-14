import "server-only"
import type { PolicyChange, PolicyChangeSink } from "@/modules/delegation/@types"

export const logPolicyChange: PolicyChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logPolicyChangeFailure(change: PolicyChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "delegation.policy_change.delivery_failed",
      change: change.type,
      recordId: change.recordId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
