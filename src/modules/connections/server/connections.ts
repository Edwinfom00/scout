import "server-only"
import { getDb } from "@/db"
import { getComposioGateway } from "@/lib/composio/client"
import { createDrizzleToolConnectionRepository } from "@/modules/connections/server/connection-repository"
import { logConnectionsChange, logConnectionsChangeFailure } from "@/modules/connections/server/connection-events"
import { createConnectionsService, type ConnectionsService } from "@/modules/connections/server/connections-service"

let service: ConnectionsService | undefined

export function getConnectionsService(): ConnectionsService {
  service ??= createConnectionsService({
    repository: createDrizzleToolConnectionRepository(getDb()),
    getGateway: getComposioGateway,
    onChange: logConnectionsChange,
    onChangeFailure: logConnectionsChangeFailure,
  })
  return service
}
