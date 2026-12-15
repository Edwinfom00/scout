import type { ExtractedListing, IngestCounters } from "@/modules/opportunity-index/@types"
import type {
  DISCOVERY_ERRORS,
  SOURCE_ADAPTER_KEYS,
  SOURCE_HEALTH_STATES,
  SOURCE_INSTANCES,
  SOURCE_OUTCOMES,
  SOURCE_REVIEW_STATES,
  SYNC_RUN_STATES,
  SYNC_TRIGGERS,
} from "@/modules/discovery/constants/sources"

type Member<T extends readonly unknown[]> = T[number]

export type SourceAdapterKey = Member<typeof SOURCE_ADAPTER_KEYS>

export type SourceInstance = Member<typeof SOURCE_INSTANCES>

export type SourceReviewState = Member<typeof SOURCE_REVIEW_STATES>

export type SourceHealth = Member<typeof SOURCE_HEALTH_STATES>

export type SyncTrigger = Member<typeof SYNC_TRIGGERS>

export type SyncRunState = Member<typeof SYNC_RUN_STATES>

export type SourceOutcome = Member<typeof SOURCE_OUTCOMES>

export type DiscoveryError = Member<typeof DISCOVERY_ERRORS>

export type DiscoveryResult<T> = { ok: true; value: T } | { ok: false; error: DiscoveryError }

export type SourceCatalogEntry = {
  adapterKey: SourceAdapterKey
  boardToken: string
  instance: SourceInstance
  organizationName: string
  organizationWebsite: string | null
  priority: number
}

export type SourceRegistration = SourceCatalogEntry & {
  id: string
  adapterVersion: string
  catalogVersion: string
  enabled: boolean
  review: SourceReviewState
  reviewNote: string | null
  policyVersion: string
  health: SourceHealth
  consecutiveFailures: number
  circuitOpenUntil: Date | null
  lastAttemptAt: Date | null
  lastSuccessAt: Date | null
  lastListingCount: number | null
  lastOutcome: SourceOutcome | null
}

export type SourceEligibility =
  | { eligible: true }
  | { eligible: false; reason: "disabled" | "review_not_approved" | "review_rejected" | "paused" | "circuit_open" | "policy_outdated" }

export type FetchResult =
  | { ok: true; body: unknown; bytes: number; requests: number }
  | { ok: false; outcome: Exclude<SourceOutcome, "success" | "partial">; status: number | null; requests: number; bytes: number; retryAfterMs: number | null }

export type SourceHttpClient = {
  getJson(url: string, allowedOrigin: string): Promise<FetchResult>
}

export type AdapterFetch =
  | { ok: true; listings: ExtractedListing[]; complete: boolean; requests: number; bytes: number; skipped: number }
  | { ok: false; outcome: Exclude<SourceOutcome, "success" | "partial">; requests: number; bytes: number; retryAfterMs: number | null }

export type SourceAdapter = {
  key: SourceAdapterKey
  version: string
  fetchBoard(source: SourceRegistration, http: SourceHttpClient): Promise<AdapterFetch>
}

export type SyncCounters = IngestCounters & { httpRequests: number; responseBytes: number }

export type SyncRunRecord = {
  id: string
  sequence: number
  sourceId: string
  workKey: string
  trigger: SyncTrigger
  state: SyncRunState
  correlationId: string
  triggerRunId: string | null
  attempts: number
  adapterVersion: string
  policyVersion: string
  outcome: SourceOutcome | null
  counters: SyncCounters | null
  durationMs: number | null
  leaseExpiresAt: Date | null
  createdAt: Date
  startedAt: Date | null
  completedAt: Date | null
}

export type SyncReport = {
  runId: string
  sourceId: string
  state: SyncRunState
  outcome: SourceOutcome | null
  counters: SyncCounters | null
  retryable: boolean
}

export type RefreshPlan = {
  due: readonly string[]
  fresh: readonly string[]
  ineligible: readonly { sourceId: string; reason: Exclude<SourceEligibility, { eligible: true }>["reason"] }[]
  deferred: readonly string[]
}

export type RefreshRequest = {
  trigger: SyncTrigger
  correlationId: string
  maxSources?: number
  force?: boolean
}

export type RefreshOutcome = {
  plan: RefreshPlan
  dispatched: readonly { sourceId: string; runId: string }[]
  reused: readonly string[]
  failed: readonly string[]
}

export type DiscoveryEvent = {
  type: string
  [key: string]: string | number | boolean | null
}

export type DiscoveryEventSink = (event: DiscoveryEvent) => void
