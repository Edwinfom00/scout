export const SOURCE_ADAPTER_KEYS = ["greenhouse", "lever", "ashby"] as const

export const SOURCE_INSTANCES = ["global", "eu"] as const

export const SOURCE_REVIEW_STATES = ["pending", "approved", "rejected", "expired"] as const

export const SOURCE_HEALTH_STATES = ["healthy", "degraded", "paused", "circuit_open"] as const

export const SYNC_TRIGGERS = ["scheduled", "requested", "operator"] as const

export const SYNC_RUN_STATES = ["queued", "running", "completed", "partial", "failed", "skipped", "cancelled"] as const

export const SOURCE_OUTCOMES = [
  "success",
  "partial",
  "rate_limited",
  "retryable",
  "unavailable",
  "policy_blocked",
  "schema_drift",
  "not_found",
  "terminal",
] as const

export const SOURCE_POLICY_VERSION = "source-policy.1"

export const SOURCE_CATALOG_VERSION = "source-catalog.2026-12-15"

export const ADAPTER_VERSIONS = {
  greenhouse: "greenhouse-job-board.1",
  lever: "lever-postings.1",
  ashby: "ashby-posting-api.1",
} as const

export const SOURCE_ORIGINS = {
  greenhouse: { global: "https://boards-api.greenhouse.io", eu: "https://boards-api.greenhouse.io" },
  lever: { global: "https://api.lever.co", eu: "https://api.eu.lever.co" },
  ashby: { global: "https://api.ashbyhq.com", eu: "https://api.ashbyhq.com" },
} as const

export const SOURCE_HTTP_POLICY = {
  timeoutMs: 45_000,
  maxResponseBytes: 32 * 1024 * 1024,
  maxAttempts: 3,
  baseBackoffMs: 1_000,
  maxBackoffMs: 30_000,
  maxRetryAfterMs: 120_000,
  userAgent: "ScoutDiscovery/1.0 (+shared public job index; contact via operator)",
} as const

export const SOURCE_SCHEDULE_POLICY = {
  refreshIntervalHours: 12,
  maxSourcesPerRefresh: 40,
  syncConcurrency: 4,
  failureThresholdForCircuit: 3,
  circuitOpenMinutes: 60 * 6,
  degradedAfterFailures: 1,
  syncLeaseMinutes: 20,
} as const

export const DISCOVERY_TASK_IDS = {
  syncSource: "discovery.sync-source",
  refreshSources: "discovery.refresh-sources",
  reapSyncRuns: "discovery.reap-sync-runs",
} as const

export const DISCOVERY_ERRORS = ["source_not_found", "source_not_eligible", "store_unavailable", "dispatch_failed"] as const
