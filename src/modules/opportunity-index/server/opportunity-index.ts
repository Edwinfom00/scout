import "server-only"
import { getDb } from "@/db"
import { getTransactionalDb } from "@/db/transactional"
import { getPlaceDirectory } from "@/modules/geography/server/place-data"
import { createDrizzleIndexStore } from "@/modules/opportunity-index/server/drizzle-index-store"
import { createIngestService, type IngestService } from "@/modules/opportunity-index/server/ingest-service"
import { createOpportunityReadRepository, type OpportunityReadRepository } from "@/modules/opportunity-index/server/opportunity-repository"
import { createPlaceResolver } from "@/modules/opportunity-index/server/place-resolver"

let ingestService: IngestService | undefined

let readRepository: OpportunityReadRepository | undefined

export function getIngestService(): IngestService {
  ingestService ??= createIngestService({
    store: createDrizzleIndexStore(getTransactionalDb()),
    resolver: createPlaceResolver(getPlaceDirectory()),
  })
  return ingestService
}

export function getOpportunityReads(): OpportunityReadRepository {
  readRepository ??= createOpportunityReadRepository(getDb())
  return readRepository
}
