import type {
  SourceCatalogEntry,
  SourceHealth,
  SourceOutcome,
  SourceRegistration,
  SourceReviewState,
  SyncCounters,
  SyncRunRecord,
  SyncRunState,
  SyncTrigger,
} from "@/modules/discovery/@types";

export type NewSyncRun = {
  sourceId: string;
  workKey: string;
  trigger: SyncTrigger;
  correlationId: string;
  adapterVersion: string;
  policyVersion: string;
};

export type SourcePatch = Partial<{
  enabled: boolean;
  priority: number;
  review: SourceReviewState;
  reviewNote: string | null;
  health: SourceHealth;
  consecutiveFailures: number;
  circuitOpenUntil: Date | null;
  lastAttemptAt: Date;
  lastSuccessAt: Date;
  lastListingCount: number;
  lastOutcome: SourceOutcome;
}>;

export type RunCompletion = {
  state: Extract<
    SyncRunState,
    "completed" | "partial" | "failed" | "skipped" | "cancelled" | "queued"
  >;
  outcome: SourceOutcome | null;
  counters: SyncCounters | null;
  durationMs: number | null;
  completedAt: Date | null;
};

export type CatalogSyncResult = { inserted: number; updated: number };

export type DiscoveryStore = {
  listSources(): Promise<SourceRegistration[]>;
  getSource(sourceId: string): Promise<SourceRegistration | null>;
  syncCatalog(
    entries: readonly (SourceCatalogEntry & {
      id: string;
      adapterVersion: string;
    })[],
    catalogVersion: string,
    policyVersion: string,
  ): Promise<CatalogSyncResult>;
  updateSource(sourceId: string, patch: SourcePatch): Promise<void>;
  createRun(run: NewSyncRun): Promise<{ run: SyncRunRecord; created: boolean }>;
  attachTriggerRun(runId: string, triggerRunId: string): Promise<void>;
  claimRun(
    runId: string,
    now: Date,
    leaseUntil: Date,
  ): Promise<SyncRunRecord | null>;
  finishRun(runId: string, completion: RunCompletion): Promise<void>;
  getRun(runId: string): Promise<SyncRunRecord | null>;
  listRuns(options: {
    sourceId?: string;
    limit: number;
  }): Promise<SyncRunRecord[]>;
  reapExpiredLeases(now: Date): Promise<string[]>;
};
