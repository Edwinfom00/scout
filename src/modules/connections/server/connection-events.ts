import "server-only"
import type { ConnectionsChange, ConnectionsChangeSink } from "@/modules/connections/@types"

export const logConnectionsChange: ConnectionsChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logConnectionsChangeFailure(change: ConnectionsChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "connections.change.delivery_failed",
      change: change.type,
      recordId: change.recordId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
