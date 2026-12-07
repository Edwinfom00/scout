# Economics and resource management

Status: **Established for M0.7 documentation contracts**, except items explicitly marked **Proposed** or **Open**.

M0.7 defines how Scout stays free-first while bounding what each user, provider, and the platform as a whole can consume. It refines the confirmed budget rules (BR-050–BR-062), the M0.4 [discovery cost contract](../discovery/compliance-cost-and-recovery.md), and the M0.5 [budget and resource envelope](../agent-runtime.md#budget-and-resource-envelope). It authorizes documentation and [ADR 0010](../decisions/0010-economics-quotas-and-resource-governance.md) only. It does not authorize application code, dependency installation, schemas, migrations, provider accounts, payment providers, pricing, jobs, deployments, or infrastructure.

## Map

| Document | Source of truth for |
|---|---|
| [Quota, metering, and token accounting](quota-and-metering.md) | Five-hour weekly quota, quota periods and resets, usage segments, token accounting, price books, ledger, reservations, settlement, checkpoint-based suspension |
| [Cost controls and graceful degradation](cost-controls-and-degradation.md) | Cost-minimization order, admission and concurrency, tenant envelopes, provider budgets, global spending cap, degradation levels, failure recovery |
| [Cost attribution and observability](attribution-and-observability.md) | Shared infrastructure versus personal consumption, attribution rules, cost-per-mission records, metrics, audiences |
| [Entitlements and future billing](entitlements-and-billing.md) | Free-first model, free-tier limitations, commercial-use restrictions, extensible entitlements, future billing contracts |
| [Cost scenarios](cost-scenarios.md) | Worked paths that show expected charging, blocking, and degradation behavior |
| [M0.7 acceptance criteria](acceptance-criteria.md) | Verifiable evidence required before implementation and release |

## Two economies, never merged

Scout separates what a user is entitled to from what Scout spends.

| Economy | Unit | Audience | Authority |
|---|---|---|---|
| **User entitlement** | Autonomous execution seconds per quota period, plus feature entitlements | User-visible | Confirmed five-hour ceiling (BR-050); entitlement plans narrow, never widen, product rules |
| **Internal resource control** | Tokens, provider calls, browser seconds, storage, money, concurrency slots | Operators; never shown to users as money (BR-054) | Tenant envelopes, provider budgets, global spending cap, operator controls |

Remaining weekly time never relaxes an internal control, and internal headroom never extends weekly time. Both are deterministic inputs to the [central policy decision](../trust-security/policy-and-approval.md).

Cost is also split by scope. **Shared infrastructure cost** (platform baseline, GDE discovery, public intelligence, platform skills) is charged to shared ledgers and never to a user. **Personal agent consumption** (PAR missions, private inference, private storage) is charged to the tenant. See [attribution](attribution-and-observability.md).

```mermaid
flowchart LR
    R[Work unit request] --> E[Entitlements: feature and quota allowed?]
    E --> B[Budget: weekly time reservation]
    B --> C[Cost Guard: tenant envelope, provider budget, global cap, concurrency]
    C --> P[Central policy decision]
    P --> W[Bounded work unit]
    W --> M[Usage meter]
    M --> L[(Append-only usage ledger)]
    L --> O[Cost projections and metrics]
    L --> D[Degradation level]
    D --> C
```

Every arrow is a module contract call or committed event. No step can be skipped by a route, skill, model, worker, or adapter.

## Economic invariants

1. **Five hours is a ceiling.** Charged autonomous time for one tenant cannot exceed 18,000 seconds in one quota period under any concurrency, retry, credit, or entitlement combination.
2. **Reserve before spend.** No inference, provider call, browser session, or autonomous unit starts without held reservations covering its maximum bounded cost on every applicable dimension.
3. **Bounded by construction.** A reservation includes worst-case duration and token output, so in-flight work cannot overrun a quota, envelope, provider budget, or global cap.
4. **Ledger is truth.** The append-only, idempotent usage ledgers (tenant ledger in Budget and Cost; shared, provider, operator, and global ledgers in Cost Guard) are the only source for balances. Metrics, dashboards, Trigger.dev history, and provider consoles are projections or reconciliation inputs.
5. **Scope before work.** Every unit is attributed to exactly one cost scope before execution; shared work cannot carry tenant identity, and tenant work cannot be reclassified as shared.
6. **Reuse before spend.** Completed outcomes, caches, canonical memory, incremental derivation, and deterministic skills are tried before new inference or provider work.
7. **Unknown fails closed.** Missing reset policy, charging policy, price, threshold, or entitlement configuration blocks the affected expensive operation with a stable reason.
8. **Exhaustion suspends, never corrupts.** Exhaustion stops work at a committed checkpoint, settles usage, releases unused reservation, and records a resumable suspension.
9. **Degrade coverage, not truth.** Degradation reduces freshness, coverage, or optional features visibly; it never lowers evidence quality, skips verification, substitutes an unevaluated model, or repeats an action (BR-055).
10. **Safety is never rationed.** Pause, cancel, revoke, kill switch, consent changes, deletion requests, and audit remain available at every degradation level and are never blocked by exhaustion.
11. **Entitlements are not authority.** An entitlement only permits Scout to offer a capability; policy, consent, mode, and budget are still required.
12. **Billing never authorizes directly.** A future payment provider can only request a Scout-owned entitlement change; it cannot grant quota, features, or authority.

## Status

- **Established:** the two-economy separation, shared-versus-personal scopes, reservation-before-spend, append-only ledger, no carry-over or transfer of weekly time, checkpoint suspension, degradation principles, entitlement contracts, and disabled billing port.
- **Proposed:** weekly reset timing (BR-056), active-versus-waiting charging (BR-057), the timezone-change mechanic, fault credits (BR-058), degradation level boundaries, commercial-use restrictions (BR-063, BR-064), and downgrade handling (BR-065), all recorded in [business rules](../../product/business-rules.md).
- **Open:** every numeric token, money, concurrency, mission, storage, and threshold value; price-book sources; model fallback configurations; paid plans, pricing, currency, tax, refunds, and payment provider; suspended-execution expiry; operator approval rules for raising caps.

Unresolved items stay configurable and disabled. An implementing agent must not pick a value because a document needs one.
