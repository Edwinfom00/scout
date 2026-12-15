import "server-only"
import type { IngestBatch, IngestResult } from "@/modules/opportunity-index/@types"
import { getIngestService } from "@/modules/opportunity-index/server/opportunity-index"

export function ingestSourceObservations(batch: IngestBatch): Promise<IngestResult> {
  return getIngestService().ingest(batch)
}
