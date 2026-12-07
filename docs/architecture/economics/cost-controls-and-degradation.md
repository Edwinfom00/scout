# Cost controls and graceful degradation

Status: **Established for M0.7 documentation contracts**, except items marked **Proposed** or **Open**. All numeric limits, thresholds, and splits are **Open configuration**; missing values fail closed.

The Cost Guard ([messaging and execution](../messaging-and-execution.md)) is the deterministic service that applies these controls. M0.7 places its shared, provider, operator, and global ledgers in a Foundation-level Cost Guard module with no tenant identity, so GDE and PAR can both use it; tenant envelopes remain in the PAR Budget and Cost module. It returns stable decision codes and never calls a model.

## 1. Cost-minimization order

Cheaper paths are mandatory first steps, not optimizations. Each lever has a measured effect in [observability](attribution-and-observability.md).

| Order | Lever | Mechanism | Source | Measured by |
|---|---|---|---|---|
| 1 | No-op detection | A permanent mission compares source and memory watermarks; when nothing changed it completes without inference | [Agent runtime](../agent-runtime.md) | No-op run share |
| 2 | Completed-outcome reuse | Idempotent occurrence and work keys return committed results | M0.3, M0.5 | Duplicate-work avoidance |
| 3 | Shared indexing | One GDE retrieval and extraction serves every tenant | [Discovery](../discovery/README.md) | Shared cost per canonical opportunity |
| 4 | Native discovery | Structured and static retrieval before crawl, browser, AI extraction, or external search | M0.4 | Cost by escalation stage |
| 5 | Exact cache | Dependency-validated public and private cache entries | [Cache](../intelligence/cache-and-incremental-processing.md) | Cache hit ratio, avoided cost |
| 6 | Persistent intelligence | Canonical memory and templates answer without inference | M0.3 | Inference avoidance rate |
| 7 | Incremental processing | Recompute only changed dependencies | M0.3 | Incremental efficiency |
| 8 | Deterministic skills | Rule-based filters, matching, and step templates before model planning | M0.5 | Deterministic plan share |
| 9 | Skill reuse | Evaluated platform skills replace ad hoc prompting | M0.3 | Inference calls per outcome |
| 10 | Minimal context | Context Compiler hard token budget and stable prefixes | M0.3 | Tokens per call, cached-input share |
| 11 | Bounded inference | Only unresolved extraction, ranking, classification, planning proposals, or drafts | M0.5 | Cost per accepted outcome |

Event debounce, coalesced schedule ticks, batched shared embeddings, and bounded fan-out apply at every level. Cost optimization never permits lower-quality evidence, fabricated data, skipped consent, or duplicate action (BR-055).

## 2. Admission and concurrency

Concurrency is bounded independently at these levels: global runtime, worker pool, provider/capability, tenant, mission, and resource class (M0.5).

- A concurrency slot is a leased reservation dimension with a fencing token. It is the first dimension acquired.
- Saturation is not exhaustion. Work waits in a tenant-fair queue, queued time is never charged, and the user sees `queued_for_capacity`.
- Tenant-fair selection prevents one tenant from occupying global slots. Fairness never relaxes a tenant's own limits.
- Structural limits bound demand before execution: active missions per tenant, minimum interval for permanent missions, event-subscription count, plan fan-out, and units per execution. Values are **Open** entitlement or configuration.
- The priority order remains the **Proposed** M0.5 policy. Control-plane commands always preempt metered work.

## 3. Tenant internal envelope

Each tenant has an internal envelope covering tokens, model calls, provider calls, external search, storage, and money for **both** autonomous and interactive work. Discovery ranking, Copilot drafting, and CV extraction do not consume weekly time but do consume this envelope (BR-054).

- Envelope windows (for example daily and per quota period) and values are **Open**.
- Exhaustion of the envelope narrows only the affected capability class, for example `ai_drafting_limited`. Deterministic and cached features remain available.
- Users see a capability-level message and reason code, never an internal money figure.
- An envelope cannot be raised by a skill, a model, or the user. Only an operator configuration version or a future entitlement change can raise it.

## 4. Provider budgets

```text
ProviderBudget {
  providerKey
  capabilityClass
  periodKey
  allowance: { money?, units? }
  partitions: { shared, personal, control_plane }
  thresholds: { conserve, restrict, essential }
  hardLimit
  configurationVersion
  state: normal | conserve | restrict | essential | exhausted
}
```

- Every paid provider has a budget: model inference, external search fallback, connected tools, durable execution compute, object storage, and database usage where metered.
- **Partitions** keep shared GDE work from starving personal agents, and both from starving control-plane work. A partition may borrow unused allowance only if the configuration explicitly allows it. The `control_plane` partition is never lent.
- Crossing a threshold changes only that provider's degradation state. A provider at its hard limit returns `provider_budget_exhausted`; the Tool Registry does not route to an unapproved alternative.
- A provider budget can be lowered by an operator immediately. Raising it requires an authenticated, audited operator action. Whether two-person approval is required is **Open**.

## 5. Global spending cap

```text
GlobalSpendCap {
  periodKey
  hardCapMoney
  thresholds: { conserve, restrict, essential }
  allocations[]: { poolKey, leasedMoney, leaseExpiresAt }
  configurationVersion
}
```

- The cap bounds total platform spend across all scopes in a period. It is the final reservation dimension.
- To avoid a single hot row, worker pools lease bounded allocations. The sum of unexpired allocations plus settled spend never exceeds the cap. Expired allocations return unused value.
- When settled spend plus outstanding allocations reaches a threshold, the platform degradation level rises deterministically.
- An unknown spend state, for example a stale allocation that cannot be reconciled, is treated as fully spent until reconciled.

## 6. Degradation levels

Degradation is a deterministic, versioned function of ledger state, provider budgets, provider health, and operator overrides. It applies globally or per provider, capability class, or tenant scope. **Proposed** level boundaries:

| Level | Trigger | Behavior |
|---|---|---|
| `normal` | All budgets below the conserve threshold | Full service within limits |
| `conserve` | Conserve threshold reached | Prefer cache and memory, defer optional enrichment, lengthen intervals of permanent missions within user bounds, disable external search fallback for new work |
| `restrict` | Restrict threshold reached | Pause new GDE AI extraction and browser rendering; admit only user-started and safety work; permanent missions are deferred and coalesced |
| `essential` | Essential threshold reached | No new inference or paid provider calls; serve index, memory, and cached results; Copilot offers template-only drafting; running units finish inside their reservations and block |
| `halted` | Hard cap, kill switch, or unreconciled spend | No metered work; control-plane only |

**Always available at every level:** authentication, viewing own data and audit, pause, cancel, revoke, kill switch, consent and policy changes, deletion requests, quota display, and data export (export may be queued but is not refused). M0.10 adds: the stop and pause control, `control` and `intervention` notifications, presence, the memory view, persona settings, and conversation intents answerable from projections without inference.

M0.10 optional features degrade in this order: proactive recommendation generation is deferred at `conserve`; inference-backed conversation intents are limited to user-started requests at `restrict` and unavailable at `essential`; the since-you-were-away briefing always remains, built from projections.

**Never allowed at any level:** lower evidence standards, skipped freshness or recipient verification, use of an unevaluated model, silent loss of coverage, or a duplicate external action. Reduced coverage is labelled, for example "external search fallback paused".

### Model fallback

A cheaper model configuration may replace the default only if it is an accepted, evaluated configuration pinned to the skill version for that step. Otherwise the step blocks. Model fallback policy is an **Open** product requirement.

## 7. Exhaustion behavior

| Exhausted dimension | New work | Running work | User sees |
|---|---|---|---|
| Weekly time | Not admitted; `blocked` | Finishes current unit, checkpoints, blocks | Time used, reset time when known |
| Tenant envelope | Affected capability class denied | Unit finishes in reservation; next inference unit blocks | Capability limited temporarily |
| Provider budget | Capability denied; no unapproved alternative | Checkpoint and block | Feature or coverage temporarily unavailable |
| Global cap | Per degradation level | Per degradation level | Service-level notice |
| Concurrency | Queued, not charged | Unaffected | Queued for capacity |
| Rate limit or circuit open | Retry after provider timing | Checkpoint and `retry_scheduled` | Waiting on provider |

## 8. Failure recovery

| Failure | Required behavior |
|---|---|
| Cost Guard unavailable | Deny metered work; control-plane commands remain available |
| Provider invoice exceeds settled ledger | Record an `adjust` entry against the shared or operator scope; lower thresholds; never charge users retroactively |
| Allocation lease holder dies | Lease expires; unused value returns after reconciliation |
| Provider changes pricing without notice | Mark price book entry stale; block expensive stages until a new version is accepted |
| Degradation flaps near a threshold | Apply hysteresis from the versioned configuration; level changes are audited |
| Reset-time admission spike | Staggered tenant-fair re-admission; global cap and concurrency still apply |
| Abuse burst from one tenant | Tenant structural limits and envelope deny; global capacity is unaffected |
| Operator lowers a cap mid-period | New reservations use the new cap; held reservations complete; nothing is retroactively charged |
