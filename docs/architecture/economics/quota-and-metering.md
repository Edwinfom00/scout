# Quota, metering, and token accounting

Status: **Established for M0.7 documentation contracts**, except items marked **Proposed** or **Open**. Numeric limits are not selected here.

The PAR Budget and Cost module owns quota periods, usage segments, the tenant ledger, tenant reservations, settlement, credits, and resource suspensions. The Foundation Cost Guard module owns the shared, provider, operator, and global ledgers and the price book; it never stores tenant identity. Both use the same ledger entry contract in separate repositories. Execution requests reservations and reports measurements through Budget and Cost public commands; it never writes ledger rows.

## 1. Weekly autonomous execution quota

**Confirmed (BR-050, FR-017, AC-043):** each user receives at most five hours (18,000 seconds) of autonomous execution per week. In Scout's model, a user owns one tenant and one persistent agent, so the quota is held per tenant.

**Established consequences of the five-hour ceiling:**

- Unused time does not carry over, cannot be borrowed from a future period, and cannot be pooled, transferred, gifted, or shared between tenants.
- Credits and entitlement changes can restore or narrow time within a period but cannot raise charged time above 18,000 seconds.
- Creating extra missions, sessions, or concurrent executions does not create extra time; all autonomous work of a tenant draws from one balance.
- The quota is a user entitlement only. Internal controls may stop work earlier (BR-054).

| Activity | Charged to weekly time | Notes |
|---|---|---|
| Autonomous mission execution units | Yes, per accepted charging policy | Includes scheduled, event-driven, and one-time background work |
| User browsing in Discovery | No | Still subject to the tenant internal envelope |
| Copilot drafting and editing by the user | No | Inference is subject to the tenant internal envelope |
| Waiting for provider, scheduled delay, paused for user | **Proposed** no (BR-057) | Recorded separately so either policy can be applied |
| Shared GDE discovery and indexing | No | Shared ledger only |
| Deletion, export, revocation, cancellation work | No | Never blocked by exhaustion |
| Operator backfills, migrations, incident reprocessing | No | Operator scope |

## 2. Quota periods and resets

```text
QuotaPeriod {
  tenantId
  periodKey
  resetPolicyVersion
  chargePolicyVersion
  timezoneSnapshot
  startsAt
  endsAt
  allowanceSeconds
  state: open | closed
  openedAt
}
```

- Boundaries are stored as UTC instants computed once when the period opens. Later configuration changes never move an open period's `endsAt`.
- The reset rule is **Proposed** (BR-056: Monday 00:00 in the user's configured timezone). Until a reset policy version is accepted, autonomous admission fails closed with `quota_policy_unresolved`, as required by M0.5.
- Daylight-saving transitions change the wall-clock length of a period, not its allowance.
- **Proposed timezone change mechanic:** a new timezone applies from the next period. The next period starts at the current `endsAt` and ends at the first boundary in the new timezone that is at least seven days later. Periods may therefore lengthen but never shorten, so no early reset is possible.
- A period opens lazily and deterministically on first need from `(tenantId, resetPolicyVersion, timezoneSnapshot, previous endsAt)`. Concurrent openers converge on the same `periodKey` through a uniqueness constraint.
- A period boundary emits a `QuotaPeriodOpened` event used only to re-admit resource-blocked work. It never starts work directly; re-admission runs the full authorization and recovery protocol and is tenant-fair and staggered to avoid a reset-time spike.
- A reservation belongs to the period in which it was made. Work that continues past `endsAt` requires a new reservation in the next period.

## 3. Usage metering

Workers report measured segments; Budget and Cost classifies and charges them.

```text
UsageSegment {
  segmentId
  scope
  tenantId?
  executionId?
  stepId?
  workUnitKey
  fencingToken
  segmentClass: active_model | active_tool | orchestration
              | waiting_provider | waiting_user | scheduled_delay
              | queued | paused
  startedAt
  endedAt
  measuredDurationMs
  clockSource
}
```

- Duration comes from Scout's clock port and the worker's monotonic clock within a valid fenced lease. Provider timestamps are reconciliation evidence only.
- A segment from a stale fencing token is rejected.
- A versioned `ChargePolicy` maps segment classes to chargeable time. **Proposed** (BR-057): `active_model`, `active_tool`, and `orchestration` are chargeable. Queued time is never chargeable, because queueing reflects Scout's capacity, not user work.
- Other metered units: model input, cached input, and output tokens; model calls; provider calls by capability class; external search queries; HTTP requests and bytes; browser seconds; artifact and storage bytes; and workspace seconds (disabled until Daytona is accepted).

### Price book

```text
PriceBookEntry {
  priceBookVersion
  providerKey
  capabilityClass
  unit
  unitPriceMinor
  currency
  precisionScale
  source: contract | published | estimate
  effectiveFrom
  effectiveUntil?
}
```

Money is derived from units and stored as integers in minor units with a declared precision scale. The price book is internal configuration and is never shown to users. When a price is missing for an expensive stage, that stage fails closed (matching M0.4). Settlement records the `priceBookVersion` used; a later price change does not rewrite settled history but may add a labelled `adjust` entry after provider reconciliation.

## 4. Token accounting

1. **Count before call.** The Context Compiler records an exact input token count in the `ContextManifest` using a pinned tokenizer version.
2. **Reserve the maximum.** Token reservation = counted input + the configured maximum output for the skill step. The provider request sets the same maximum output, so output cannot exceed the reservation.
3. **Check every ceiling.** The reservation must fit per-call, per-unit, per-execution, tenant-envelope, provider-budget, and global-cap limits. Any missing ceiling fails closed.
4. **Settle from provider usage.** Provider-reported input, cached input, and output tokens are authoritative for money. If usage is missing, settle at counted input plus reserved maximum output and mark the entry `estimated`.
5. **Detect drift.** Reported input above the counted input is an estimator-drift fact. Settle the actual value, record a sanitized incident, and disable that model configuration for the skill step after repeated drift until it is re-evaluated.
6. **Abort conservatively.** A cancelled or interrupted stream settles at reported partial usage, or at the full reservation when usage is unknown.
7. **Meter every attempt.** Retries and schema-invalid outputs are separate metered calls and count toward the unit's ceilings. A retry needs its own reservation.
8. **Keep prefixes stable.** The compiler places stable, non-personal skill instructions before variable content so provider-side prompt caching can apply. Cached-input tokens are recorded separately. Correctness never depends on a provider cache hit.

Tokens are an internal unit. Users see time, mission outcomes, and blocked reasons, not token or money balances.

## 5. Ledger, reservations, and settlement

```text
UsageLedgerEntry {
  entryId
  ledgerScope: tenant | shared | provider | global | operator
  tenantId?
  periodKey
  kind: reserve | settle | release | expire | credit | adjust
  dimension
  quantity
  reservationId
  idempotencyKey
  reasonCode
  priceBookVersion?
  causeReference: { executionId?, stepId?, workUnitKey?, sharedJobId? }
  estimationState: measured | estimated
  recordedAt
}

ResourceReservation {
  reservationId
  workUnitKey
  fencingToken
  dimensions[]: { ledgerScope, dimension, quantity }
  maximumDuration
  state: held | settled | released | expired
  expiresAt
}
```

- The ledger is append-only. Balance projections update in the same transaction as their ledger entries and can be rebuilt from the ledger.
- Every entry is idempotent by `idempotencyKey` derived from reservation, kind, and work unit. A duplicate settlement returns the original result.
- Each owner places its holds atomically within its own transaction. Across owners, a unit is all-or-nothing from the work's perspective: it starts only when every required hold is held. Holds are acquired in a fixed order (concurrency slot, tenant weekly time, tenant internal envelope, provider allowance, global allowance) to prevent deadlock. A failed acquisition releases earlier holds idempotently, and hold expiry reclaims any left after a crash. A pending hold already counts against its balance, so no ordering or crash can cause an overrun.
- Time reservation = estimated active duration + the maximum bounded duration of in-flight calls (timeouts). This makes a weekly overrun impossible by construction.
- Settlement charges measured chargeable usage up to the reservation and releases the remainder. An actual value above the reservation is recorded as `overrun`, fails the safety metric that must stay zero, and blocks further units for that skill step until reviewed.
- An expired reservation is reclaimed by a reaper only after the lease is lost and the fencing token prevents further commits. Reported segments are then settled and the rest is released.
- A **Proposed** fault credit (BR-058) restores charged time lost to a Scout-attributable fault such as a worker crash before commit or a platform bug. A credit never exceeds the time charged for the failed unit and never raises the period above 18,000 seconds. Provider failures and user-caused rework are not credited automatically.

## 6. Checkpoint-based suspension

- **Admission.** An occurrence starts only if a reservation reaching its next safe checkpoint fits all limits (BR-051). Otherwise the execution is `blocked` with a resource reason code and does not start.
- **Between units.** Before each unit, Execution requests a new reservation. If it does not fit, the latest checkpoint is already committed; usage is settled, held reservations are released, and the execution moves to `blocked`.
- **Running unit at exhaustion.** Because reservations are bounded, a running unit completes or reaches its own timeout inside its reservation, commits, and then blocks. Nothing is cut mid-transaction.

```text
ResourceSuspension {
  executionId
  checkpointReference
  exhaustedDimension: weekly_time | tenant_envelope | provider_budget
                    | global_cap | degradation_level | concurrency
  ledgerScope
  periodKey?
  eligibleAfter?
  resumeRequires[]
  reasonCode
  createdAt
}
```

- **Resume.** A resource event (period opened, envelope renewed, provider budget renewed, cap raised by an operator, degradation lowered) makes matching suspensions eligible. Re-admission runs the full M0.5 recovery protocol: freshness, policy, consent, mode, capability, and a new reservation. Stale approvals and expired grants are not revived.
- **Backlog.** Permanent missions coalesce missed ticks. A week spent blocked produces at most one pending occurrence per mission.
- **User view.** The user sees the blocked reason, time used and remaining, the eligible time when known, and safe options: wait, cancel, or narrow mission scope. No purchase option exists until billing is accepted.
- **Expiry.** How long a suspended execution remains resumable is **Open** with retention policy. Until accepted, suspensions persist and resume only after full revalidation.

## Failure cases

| Failure | Required behavior |
|---|---|
| Ledger or balance store unavailable | No reservation is possible; no metered work starts; control-plane commands still work |
| Two workers settle one reservation | Idempotency key returns the first settlement; the stale fencing token is rejected |
| Worker dies holding a reservation | Reaper settles reported segments after lease loss and releases the remainder |
| Provider omits usage | Settle at the conservative estimate and mark `estimated`; reconcile when an invoice or usage export arrives |
| Price missing for a stage | Block that stage with `price_unconfigured`; deterministic and cached paths continue |
| Clock skew between workers | Durations use per-worker monotonic clocks; period boundaries use the server clock port |
| Timezone changed near a boundary | Current period stays fixed; the new timezone applies from the next period |
| Reset event delayed or lost | Lazy period opening still yields the correct period; re-admission scan recovers suspensions |
