import "server-only"
import type { DiscoveryResult, RefreshOutcome, RefreshRequest, SourceRegistration, SyncReport, SyncRunRecord } from "@/modules/discovery/@types"
import { bundledSourceCatalog, getSyncService } from "@/modules/discovery/server/discovery"

export function registerBundledSources() {
  return getSyncService().registerCatalog(bundledSourceCatalog())
}

export function requestSourceRefresh(request: RefreshRequest): Promise<RefreshOutcome> {
  return getSyncService().requestRefresh(request)
}

export function runSourceSync(runId: string): Promise<SyncReport> {
  return getSyncService().runSync(runId)
}

export function failInterruptedSourceSync(runId: string): Promise<void> {
  return getSyncService().failInterruptedRun(runId)
}

export function reapSourceSyncRuns(): Promise<string[]> {
  return getSyncService().reap()
}

export function setDiscoverySourceState(
  sourceId: string,
  patch: { enabled?: boolean; priority?: number; paused?: boolean },
): Promise<DiscoveryResult<true>> {
  return getSyncService().setSourceState(sourceId, patch)
}

export function listDiscoverySources(): Promise<SourceRegistration[]> {
  return getSyncService().listSources()
}

export function listSourceSyncRuns(options: { sourceId?: string; limit: number }): Promise<SyncRunRecord[]> {
  return getSyncService().listRuns(options)
}
