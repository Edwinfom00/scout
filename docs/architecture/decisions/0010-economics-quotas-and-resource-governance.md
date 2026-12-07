# 0010: Economics, quotas, and resource governance

Status: **Accepted**
Date: 2026-12-07

## Context

Scout is free-first (BR-060–BR-062) with a confirmed five-hour weekly autonomous ceiling (BR-050) and internal cost controls (BR-051–BR-055). M0.4 defined discovery cost reservations, and M0.5 defined the runtime resource envelope. Neither fully specifies how quotas reset, how usage and tokens are metered and settled, how shared and personal costs are separated, how provider and platform spend are capped, how service degrades under exhaustion, or how entitlements and future billing attach without weakening authority.

M0.7 is a documentation milestone. This record authorizes no application code, dependency, schema, provider or payment account, pricing, job, or infrastructure.

## Decision

- Separate the user-visible entitlement economy (autonomous seconds, feature entitlements) from internal resource controls (tokens, money, provider calls, concurrency). Neither can relax the other.
- Make the five-hour weekly ceiling absolute: no carry-over, borrowing, transfer, pooling, or entitlement above it until BR-050 is amended.
- Own quota periods, usage segments, the tenant ledger, reservations, settlement, credits, tenant envelopes, and resource suspensions in the PAR Budget and Cost module. Add a Foundation-level Cost Guard module, holding no tenant identity, for shared, provider, operator, and global ledgers, the price book, and degradation level, so the GDE can reserve shared cost without depending on PAR. Ledgers are append-only and idempotent; balances are ledger projections.
- Hold all applicable dimensions before work starts, in a fixed order with idempotent release and expiry, including worst-case in-flight duration and maximum model output, so overruns are impossible by construction.
- Meter all segment classes and apply a versioned charge policy; fail closed until reset and charge policies are accepted.
- Attribute every unit to one cost scope before execution. Shared platform, discovery, and procedural costs are never charged to users; tenant-triggered shared work is rate-limited, not billed.
- Enforce tenant envelopes, partitioned provider budgets, and a global spending cap with leased allocations. Derive deterministic, versioned degradation levels that reduce coverage and optional features but never safety, evidence quality, or data rights.
- Suspend at committed checkpoints on exhaustion and resume only through full re-admission and recovery.
- Add an Entitlements module with immutable plan versions, tenant assignments, and a closed feature registry. Entitlements are a deny-by-default policy input, never authority.
- Define a disabled, provider-agnostic billing port whose events can only request Scout-owned entitlement changes.

Reset timing, charging of waiting time, fault credits, degradation boundaries, commercial-use restrictions, downgrade handling, and all numeric values remain **Proposed** or **Open** in the [economics specification](../economics/README.md).

## Consequences

- Every expensive operation needs configured ceilings and prices; absent configuration disables it rather than running uncapped.
- Users see time and reasons, not money; operators see money and budgets; metrics never carry tenant labels.
- Shared indexing and reuse become measurable economic levers, not only performance choices.
- New Entitlements and Cost Guard modules join the module map; Budget and Cost gains tenant ledger, envelope, and suspension responsibilities.
- Introducing paid plans later requires product decisions and amendments, not ledger or authority redesign.

## Alternatives considered

- Single combined credit unit for users and internal cost: rejected because it exposes internal pricing and lets cost headroom extend autonomous time.
- Charging shared discovery to triggering tenants: rejected because it leaks demand signals into shared records and penalizes reuse.
- Post-hoc accounting without reservations: rejected because concurrent work could overrun the five-hour ceiling and caps.
- Silent model downgrade under budget pressure: rejected because it lowers evidence quality without evaluation (BR-055).
- Letting a payment provider's subscription state gate features directly: rejected because external state must not grant authority.
- Selecting numeric limits, prices, or a payment provider now: rejected because baselines and product decisions do not exist.

## Verification

Contracts, scenarios, and failure handling are in the [economics specification](../economics/README.md). Implementation evidence is defined in [M0.7 acceptance criteria](../economics/acceptance-criteria.md). No runtime, dependency, or payment integration is initialized.
