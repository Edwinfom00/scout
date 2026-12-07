# Provider routing, resilience, and cost

Status: **Established for M0.8 documentation contracts**, except items marked **Proposed** or **Open**. Every threshold, window, and ordering weight is **Open configuration**; missing values fail closed.

This applies the [M0.7 cost-minimization order](../economics/cost-controls-and-degradation.md#1-cost-minimization-order) to provider selection. Cost Guard, Budget and Cost, and the central policy decision remain the only authorities over spend and permission.

## 1. Native before paid

"Native" means work Scout can complete without a metered third-party call. Every capability resolves through these tiers in order and records why each earlier tier did not apply ([ARC-080](../acceptance-criteria.md)).

| Tier | Meaning | Examples |
|---|---|---|
| T0 Deterministic | Scout-owned rules and data | Structured filters, PostgreSQL full-text search, templates, deterministic recipient checks, map geometry validation |
| T1 Reuse | Committed outcome, dependency-validated cache, canonical memory | Prior extraction, cached geocode, unchanged mailbox cursor (no-op) |
| T2 Free native | In-process open-source libraries and approved public sources under their policies | MapLibre rendering, HTML parsing, native ATS adapters |
| T3 Included allowance | Provider free tier or included quota inside a configured partition | Composio monthly tool calls, Trigger.dev monthly credits, Gmail Standard Tier |
| T4 Metered | Paid usage | DeepSeek tokens, Composio overage, paid storage, sandbox compute |

T3 is not free in the ledger. Included allowances are tracked as provider budget units so exhausting a free tier is a predictable `provider_budget_exhausted`, not a surprise bill or a hard vendor block.

## 2. Deterministic route resolution

```text
route(capabilityKey, stepContext) -> RouteDecision {
  binding?                        opaque binding reference
  tier
  decision: use | defer | degrade | block
  nextEligibleAt?
  skippedBindings[]: { binding, reason }
  configurationVersion
}
```

The resolver walks the configured binding order and takes the first binding that passes, in this order:

1. Capability contract compatible and verification record accepted.
2. Provider and capability not disabled by kill switch.
3. Provider circuit not open for this capability class.
4. Connection (when required) `active` and healthy, with scopes granted.
5. Rate bucket has capacity, or the wait fits the step deadline.
6. Degradation level permits the capability ([M0.7 levels](../economics/cost-controls-and-degradation.md#6-degradation-levels)).
7. Cost Guard and Budget reservations succeed for every dimension.
8. Central policy decision returns `allow` for the exact operation.

`defer` means wait for a rate window, an off-peak window, or a half-open circuit. `degrade` means a declared, compatible, lower-coverage path with a visible label. `block` returns a stable reason. A model never chooses a binding or a fallback ([Tool Registry](../agent-runtime.md#provider-agnostic-tool-registry)).

## 3. Budget-aware routing

- **Price book per binding.** Each metered binding has a versioned price-book entry ([M0.7 price book](../economics/quota-and-metering.md#price-book)). A missing or stale price blocks T4 use.
- **Time-shifting deferrable work.** DeepSeek publishes off-peak rates at half of peak rates, with peak defined as 01:00–04:00 and 06:00–10:00 UTC on weekdays excluding Chinese public holidays (verified 2026-12-07). Work classes marked deferrable (shared GDE extraction backlogs, consolidation, re-embedding) may be scheduled into off-peak windows when the deadline allows. Reservations price at the peak rate unless the unit is guaranteed to start and finish off-peak. User-started work is never delayed for price.
- **Partitions.** Free-tier allowances are split into shared, personal, and control-plane partitions like any other provider budget, so shared discovery cannot exhaust the allowance a user's connector action needs.
- **No cost-driven quality loss.** A cheaper model, provider, or path is used only when it is an evaluated, compatible configuration ([BR-055](../../product/business-rules.md)).

## 4. Caching

| Cache | Scope | Rule |
|---|---|---|
| Scout exact cache and completed outcomes | Public or tenant-private per [M0.3](../intelligence/cache-and-incremental-processing.md) | Always checked first; provider caches never replace it |
| DeepSeek prefix (KV) cache | Provider-side | Context Compiler keeps stable prefixes first. Every request passes `user_id`: a keyed pseudonym per tenant for private work and a fixed shared value for GDE work, so the provider's documented KV-cache isolation never spans tenants. The value contains no personal data |
| Gmail message reads | Tenant-private | Request `metadata` or `minimal` format when bodies are not needed; the documented quota cost of full content is three times higher |
| Geocoding results | Public | Place-level queries only (city, region, country). Cached by normalized query without tenant attribution. Street-level or personal addresses are never sent to a geocoder |
| Map tiles | Browser HTTP cache | Honour provider cache headers; never send no-cache headers |
| Broker tool schemas | Platform | Pinned by toolkit version; refreshed only by a reviewed adapter change |

Private data never enters a shared cache. Cache keys for private entries include tenant scope ([ARC-011](../acceptance-criteria.md)).

## 5. Rate limiting

Buckets mirror each provider's documented unit. App-level buckets live in the Foundation Provider Registry; per-connection buckets live in Connections because they carry tenant scope.

| Provider | Documented limit (verified 2026-12-07) | Bucket |
|---|---|---|
| Gmail API | 1,200,000 quota units/min per project; 6,000 units/min per user per project; method costs vary (`messages.send` 100, `watch` 100) | Project bucket and per-connection bucket in quota units |
| Microsoft Graph Outlook | 10,000 requests per 10 minutes and 4 concurrent requests per app ID and mailbox; 150 MB upload per 5 minutes | Per-connection request and concurrency buckets |
| DeepSeek | Account-level concurrency: 2,500 (`deepseek-flash`), 500 (`deepseek-v4-pro`); excess returns 429 | Global concurrency slots per model |
| Composio | Monthly tool-call allowance per plan (Free: 10,000) | Provider budget units, partitioned |
| Trigger.dev | Per-environment concurrency (Free production: 20); queue size per queue; batch trigger token bucket | Global concurrency slots; batch dispatch |
| OSM Nominatim (public instance) | Absolute maximum 1 request/second for the whole application; no autocomplete | Not used in production (see matrix) |

Rules: honour `Retry-After` and provider-specific errors; back off with jitter; a 429 updates the bucket, not the circuit. Tenant-fair queuing applies to shared app-level buckets ([M0.7 admission](../economics/cost-controls-and-degradation.md#2-admission-and-concurrency)).

## 6. Circuit breakers

```text
CircuitState {
  providerKey, capabilityClass
  state: closed | open | half_open
  openedAt?, reasonCode?, halfOpenAfter
  window: { attempts, providerFaults }
  configurationVersion
}
```

- Count only provider-attributable faults: 5xx, timeouts before send, connection errors, schema drift. User-specific 4xx, consent errors, and 429s do not open a provider circuit.
- A per-connection fault (401, revoked account) changes connection health, never the provider circuit.
- `open` blocks new calls for the capability class and emits `provider-status`. `half_open` admits one bounded trial at a time.
- An ambiguous side-effect outcome does not count as a success during half-open and is reconciled first.
- Thresholds, windows, and hysteresis are **Open configuration**.

## 7. Fallback strategy by capability

A fallback must have the same side-effect class, the same or narrower data disclosure, equal or better evidence quality, and an accepted verification record ([adapter rule 7](../providers-and-deployment.md#adapter-rules)).

| Capability | Approved fallback | When unavailable |
|---|---|---|
| Model inference (DeepSeek) | Only an evaluated model configuration pinned to the skill version; no other model provider is approved | Deterministic or template path where the skill declares one (for example template-only drafting); otherwise `defer` or `block` |
| Email send (Gmail or Outlook via Composio) | None. Sender identity is part of the approved action; another account or provider is a different action | `waiting_provider` or pause; never send through a different account or a Scout-owned mail service |
| Email read and sync | None | Catch up later from the stored cursor; record the gap |
| Private document storage (UploadThing) | None | Uploads unavailable; already-extracted facts stay usable; artifact download shows unavailable |
| Durable execution (Trigger.dev) | None | Outbox stays pending; work resumes on recovery ([M0.2 failure matrix](../messaging-and-execution.md#failure-matrix)) |
| Map tiles | A second configured, OSM-derived tile source with compatible attribution | Map shows a reduced basemap; manual geometry drawing still works |
| Geocoding | Manual selection by drawing a radius or polygon on the map (T0, native) | Place search hidden; targeting still possible |
| Sandbox workspace (Daytona) | None | Capability unavailable; untrusted code never runs in the main runtime |
| LinkedIn | None enabled | Not offered |

## 8. Failure scenarios

| Scenario | Required behavior |
|---|---|
| Free-tier allowance exhausted mid-period | `provider_budget_exhausted` for that capability class; no automatic upgrade or overage spend without a configured budget |
| Provider changes pricing or free-tier terms | Mark price-book entry and verification record stale; block T4 use; operator review |
| DeepSeek returns 429 at the concurrency limit | Retryable; wait for slot; never fall back to an unevaluated model |
| Off-peak window missed by a deferred job | Run at the next window or at deadline at peak price within reservation; never exceed the reservation |
| Circuit flaps near threshold | Hysteresis per configuration; level changes are audited |
| Gmail quota exhausted for one user | That connection's bucket waits; other tenants unaffected |
| Composio outage | Circuit opens for connected-tool classes; connections show `provider_unavailable`; Copilot drafts remain editable; nothing is sent |
| Tile provider blocks the application | Switch to the configured alternate source without a code deployment; geometry editing unaffected |
