import "server-only"
import { getDb } from "@/db"
import { getDiscoveryEnv } from "@/lib/server-env"
import { getDurableDispatcher } from "@/lib/trigger/dispatcher"
import type { DiscoveryEventSink, SourceCatalogEntry } from "@/modules/discovery/@types"
import catalog from "@/modules/discovery/data/source-catalog.json"
import { createAdapterRegistry, defaultAdapters } from "@/modules/discovery/server/adapters/registry"
import { createDrizzleDiscoveryStore } from "@/modules/discovery/server/drizzle-discovery-store"
import { createSourceHttpClient } from "@/modules/discovery/server/http-client"
import { createSyncService, type SyncService } from "@/modules/discovery/server/sync-service"
import { ingestSourceObservations } from "@/modules/opportunity-index/server/opportunity-commands"

const logDiscoveryEvent: DiscoveryEventSink = (event) => {
  const line = JSON.stringify({ ...event, at: new Date().toISOString() })
  if (event.type.endsWith("failed")) console.error(line)
  else console.info(line)
}

let service: SyncService | undefined

export function getSyncService(): SyncService {
  service ??= createSyncService({
    store: createDrizzleDiscoveryStore(getDb()),
    adapters: createAdapterRegistry(defaultAdapters),
    http: createSourceHttpClient(),
    ingest: ingestSourceObservations,
    dispatcher: getDurableDispatcher(),
    allowUnreviewed: () => getDiscoveryEnv().DISCOVERY_UNREVIEWED_SOURCES === "enabled",
    onEvent: logDiscoveryEvent,
  })
  return service
}

export function bundledSourceCatalog(): readonly SourceCatalogEntry[] {
  return catalog.entries as SourceCatalogEntry[]
}
