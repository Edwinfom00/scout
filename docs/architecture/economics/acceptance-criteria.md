# M0.7 economics acceptance criteria

Status: **Established as documentation acceptance criteria**. Passing them requires implementation evidence; this documentation-only milestone does not claim runtime compliance.

These criteria extend the [architecture acceptance criteria](../acceptance-criteria.md), product criteria AC-043–AC-045, and the [economics specification](README.md).

## Quota and periods

- **ECO-001:** Under concurrent reservations, retries, credits, and entitlement changes, a tenant's charged autonomous time never exceeds 18,000 seconds in one quota period.
- **ECO-002:** Unused time does not carry over, cannot be borrowed from a future period, and cannot be transferred or pooled across tenants.
- **ECO-003:** Discovery browsing, Copilot editing, shared GDE work, deletion, export, control-plane commands, and operator work never consume weekly time.
- **ECO-004:** Period boundaries are stored UTC instants; timezone and DST changes cannot produce an early reset or a larger allowance.
- **ECO-005:** Without an accepted reset policy and charge policy version, autonomous admission fails closed with a stable reason.
- **ECO-006:** A lost or delayed reset event does not change the computed period; suspended work is recovered by re-admission scan.

## Metering and tokens

- **ECO-010:** Every metered segment is tied to a valid fencing token; segments from stale workers are rejected.
- **ECO-011:** Waiting, queued, paused, and active segments are recorded separately so the accepted charge policy can be applied and replayed.
- **ECO-012:** Every inference call reserves counted input plus maximum output before invocation, and the provider request sets the same output maximum.
- **ECO-013:** Settlement uses provider-reported usage when present, a conservative labelled estimate otherwise, and records tokenizer drift as an incident.
- **ECO-014:** Retries, invalid outputs, and aborted streams are metered and settled; none are free or uncounted.
- **ECO-015:** A missing price for an expensive stage blocks that stage; reports show unknown money as `unknown`, never zero.

## Ledger, reservations, and suspension

- **ECO-020:** The usage ledger is append-only and idempotent; replayed settlements and duplicate events do not change balances.
- **ECO-021:** Balances rebuilt from the ledger match the live projection.
- **ECO-022:** Work starts only when every required hold is held; holds are acquired in the documented order, failed acquisitions release earlier holds, and expiry reclaims holds left by a crash.
- **ECO-028:** The Cost Guard module stores no tenant identity, and GDE code depends on it without depending on any PAR module.
- **ECO-023:** Time reservations include the maximum in-flight duration; the overrun count is zero in load and fault tests.
- **ECO-024:** Expired reservations are reclaimed only after lease loss, with reported usage settled and the remainder released.
- **ECO-025:** Exhaustion produces a committed checkpoint, settled usage, released reservations, a `blocked` execution, and a `ResourceSuspension` with a stable reason.
- **ECO-026:** Resuming a suspension reruns freshness, policy, consent, mode, capability, and reservation checks; stale approvals and grants are not revived.
- **ECO-027:** A period blocked for resources leaves at most one pending occurrence per permanent mission.

## Cost controls and degradation

- **ECO-030:** A trace shows the reuse ladder (no-op, completed outcome, cache, memory, incremental, deterministic skill) is evaluated before new inference or paid provider work.
- **ECO-031:** Concurrency saturation queues work without charging time and without one tenant occupying global slots.
- **ECO-032:** Tenant envelope exhaustion limits only the affected capability class and shows no money values to the user.
- **ECO-033:** Provider budgets enforce shared, personal, and control-plane partitions; the control-plane partition is never lent.
- **ECO-034:** Global spend plus outstanding allocations never exceeds the hard cap; unreconciled spend is treated as spent.
- **ECO-035:** Degradation levels are deterministic, versioned, audited, and scoped; hysteresis prevents flapping.
- **ECO-036:** At every level, pause, cancel, revoke, kill switch, consent changes, deletion requests, own-data viewing, audit, and export remain available.
- **ECO-037:** No degradation path lowers evidence quality, skips verification, uses an unevaluated model, hides coverage loss, or duplicates an action.
- **ECO-038:** Raising any provider budget, envelope, or global cap requires an authenticated, audited operator action; lowering applies to new reservations immediately.

## Attribution and observability

- **ECO-040:** Every unit has exactly one cost scope assigned before execution; shared ledgers contain no tenant identity.
- **ECO-041:** Tenant-triggered shared work is rate-limited per tenant but charged to the shared scope.
- **ECO-042:** Operator reprocessing never consumes weekly time or tenant envelope.
- **ECO-043:** Every execution has a rebuildable `MissionCostSummary` reconciling reserved, settled, released, and overrun values.
- **ECO-044:** Metrics contain no tenant IDs, opportunity IDs, queries, or private content as labels; tenant drill-down is restricted and access-audited.
- **ECO-045:** Users see time and blocked reasons only; money, tokens, and provider budgets are operator-only.
- **ECO-046:** Admission and denial decisions read the ledger, never metrics.

## Entitlements and billing

- **ECO-050:** Unknown feature or entitlement keys are denied; a missing limit admits zero units, never unlimited.
- **ECO-051:** A plan version with weekly time above 18,000 seconds is rejected until BR-050 is amended.
- **ECO-052:** An allowed entitlement never substitutes for policy, consent, mode, capability, or budget checks.
- **ECO-053:** Entitlement decreases and downgrades delete no data and charge nothing retroactively.
- **ECO-054:** Abuse enforcement uses audited operator decisions; no model output alone suspends or deletes an account.
- **ECO-055:** The billing port is disabled; no payment provider, price, or payment data path exists. A future billing event can only request a Scout-owned entitlement change.

## M0.7 documentation completion

- **ECO-060:** Architecture, decision, and product maps link the economics documents, ADR 0010, and the Proposed business rules.
- **ECO-061:** Proposed reset, charging, credit, degradation, commercial-use, and downgrade rules, and every numeric limit, are visibly unresolved.
- **ECO-062:** M0.7 adds no application code, dependency manifest, installed package, database object, provider or payment account, job, deployment file, or infrastructure initialization.
