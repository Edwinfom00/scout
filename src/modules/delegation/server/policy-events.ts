import "server-only"
import type { PolicyChange, PolicyChangeSink } from "@/modules/delegation/@types"

export const logPolicyChange: PolicyChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logPolicyStoreFailure(operation: string, error: unknown) {
  console.error(
    JSON.stringify({
      type: "delegation.policy_store.failed",
      operation,
      error: error instanceof Error ? error.name : "unknown",
      message: error instanceof Error ? error.message : String(error),
      cause: error instanceof Error && error.cause instanceof Error ? error.cause.message : undefined,
      at: new Date().toISOString(),
    }),
  )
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
