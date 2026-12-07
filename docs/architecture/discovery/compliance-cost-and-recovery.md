# Compliance, cost, and recovery

Status: **Established for M0.4**. Specific legal reviews, limits, alert thresholds, and retention values remain **Open**.

## Compliance gates

Before any request, the Discovery planner verifies:

- the source and exact operation are approved, enabled, in-date, and healthy;
- origin, path, access mode, storage, and reuse are within the registered policy;
- applicable terms, robots directives, source instructions, and contractual restrictions have been reviewed;
- a bounded request, concurrency, data-retention, and cost envelope is available;
- the request contains only public, non-personal inputs.

If a gate is missing or contradictory, stop with `policy-blocked` or `review-required`, record a sanitized reason, and do not retry through a different adapter. CAPTCHA or access controls, authentication walls, robots restrictions, rate limits, and denials are not invitations to evade, rotate identities, or silently switch methods. Reconsideration requires a documented policy review.

## Rate and capacity control

Rate limiting is enforced at source, origin, adapter capability, worker pool, and global cost-guard levels. A source policy carries request spacing, burst/concurrency ceilings, maximum pages/bytes, timeouts, retry classes, backoff, and `Retry-After` handling. Numeric values are per-source approved configuration, not defaults embedded in code.

Honor source-provided retry timing; use bounded exponential backoff with jitter only where permitted. Do not retry policy denials, schema incompatibility, authentication requirements, or permanent not-found outcomes. Repeated transient failures open a circuit and pause new work. Adaptive reduction of concurrency is permitted; increasing it requires remaining within approved caps. Operator kill switches can pause a source, operation, browser workers, AI extraction, or external fallbacks without a deployment.

## Discovery budget contract

```text
DiscoveryCostReservation.v1 {
  reservationId
  costScope: shared_discovery | tenant_autonomous | tenant_interactive
  sourceId?
  operationClass
  policyVersion
  estimatedUnits: {
    httpRequests, pages, bytes, browserSeconds,
    modelInputTokens, modelOutputTokens, providerCalls
  }
  estimatedMoney?
  hardLimits
  reservedAt
  expiresAt
}

DiscoveryCostReceipt.v1 {
  reservationId
  actualUnits
  actualMoney?
  outcome
  escalationReasons[]
  measuredAt
}
```

`costScope` uses the M0.7 [cost scope](../economics/attribution-and-observability.md#1-cost-scopes) keys; the original M0.4 values `shared-public` and `tenant-private` map to `shared_discovery` and to the applicable tenant scope respectively. The central Cost Guard reserves before work, enforces per-step hard limits, settles actual usage, and releases unused reservation. A stage may proceed only if its estimate fits the remaining run, source, worker, and configured system envelope. Unknown or missing required price/token configuration fails closed for that expensive stage. A provider cannot self-report an unbounded allowance.

Shared public crawling and indexing are charged to a coarse shared operational cost ledger, never to a user identity or private budget namespace. User browsing in Discovery does not consume the five-hour autonomous execution allowance (BR-050). A tenant-private email import or any autonomous PAR work uses the applicable tenant controls and cannot be reclassified as shared GDE work. Cost allocation does not change the existing user budget or invent subscription entitlements.

Record source-level spend and work units without raw content, private queries, tenant labels, or high-cardinality opportunity identifiers in metric dimensions. Restricted operational records may hold correlation and provider receipts under retention policy. User-facing views show only information authorized for that audience.

## Measurable cost and quality signals

For each fixed source/operation/task class and observation window, publish numerator, denominator, sample size, currency, policy/adapter versions, and exclusions:

| Measure | Definition | Guard |
|---|---|---|
| Direct discovery cost | Sum of provider charges and measured model/browser/compute cost attributable to the class | Missing price configuration is reported as unknown, not zero |
| Cost per accepted source record | Direct cost / newly accepted, schema-valid source records | Report failed and rejected records separately |
| Cost per current canonical opportunity | Direct cost / canonical opportunities passing current freshness and verification rules | Do not count duplicates as new coverage |
| Cost by escalation stage | Cost and invocation count grouped by HTTP/structured, static parse, crawl, browser, AI, or external fallback | Every higher-cost invocation has a recorded escalation reason |
| Extraction yield | Accepted records / source items fetched | Compare only like source and task classes |
| Freshness coverage | Current canonical records / records eligible for freshness measurement | Stale records remain visible in denominator |
| Deduplication yield | Duplicate source records linked / valid source records | Never reward false merges; measure correction/split rate |
| Incremental efficiency | Units processed for changed records / units in affected source scope | Compare equivalent cursor/window and adapter version |
| Budget overrun | Actual usage exceeding a reservation or hard limit | Must be zero; stop before exceeding hard limit |
| Provider fallback share | External-provider accepted records / total accepted records | Each call must pass coverage, approval, privacy, and budget gates |

Efficiency targets and alert thresholds remain **Open** until workload baselines are measured. Safety guards are not open: policy violations, private-to-public flow, duplicate active work outcomes, unaccounted external calls, and hard-budget overruns must be zero.

## Failure classification and recovery

| Failure | Required behavior |
|---|---|
| Source returns rate limit | Honor retry timing, pause or reduce concurrency, checkpoint; do not escalate to another source to evade the limit |
| Source policy or terms change | Pause affected operation immediately; preserve observations and require review |
| Parser/schema drift | Quarantine affected results, retain hashes and sanitized diagnostics, stop unsafe publication |
| Browser worker failure | Record partial state, release capacity, resume from committed page checkpoint within limits |
| AI returns invalid or unsupported fields | Reject those fields; preserve valid deterministic fields and mark partial or failed |
| External provider unavailable or over budget | Return explicit coverage gap; do not conceal missing discovery |
| Database/outbox unavailable | Commit nothing and start no subsequent provider call; retry from durable Scout state |
| Worker stops before checkpoint | Repeat same idempotent work unit within remaining reservation |
| Worker stops after checkpoint before acknowledgement | Return the committed outcome without duplicating accepted records |
| Source disappears from a partial scan | Mark unknown/aging; only a complete authorized reconciliation may establish removal |
| Opportunity is stale before action | Refresh through a current primary source or block action, as required by BR-011 and BR-014 |

Persist source sync state, work keys, cursors, accepted record references, dependency watermarks, reservations, actual receipts, adapter/policy versions, and bounded checkpoint sequences in Scout-owned PostgreSQL contracts. Trigger.dev transports durable work but its run history is not the source of truth. Failed and partial runs remain inspectable and resumable; success is never inferred from an HTTP 2xx or worker acknowledgement alone.

## Invariants

1. Compliance and cost gates run before each external retrieval, browser launch, AI call, and fallback-provider call.
2. Rate limits and source denials are respected; failures never trigger a policy-bypassing fallback.
3. Every attempt is attributed to a shared-public or tenant-private scope before execution.
4. Cost and coverage metrics are reproducible and contain no private content or tenant-level public dimensions.
5. Durable checkpoints and idempotency make retries safe; current freshness is rechecked before action.
6. Missing configuration, approval, cost price, or recovery compatibility blocks the affected stage with a stable reason.
