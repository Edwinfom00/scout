# 0005: Deterministic centralized authority enforcement

Status: **Accepted**
Date: 2026-12-07

## Context

Discovery, Copilot, and Autopilot have different authority. Every side effect also depends on onboarding readiness, policy, consent, connector scope, budget, capability verification, current evidence, idempotency, and operator controls. If routes, skills, workers, models, or adapters each implement those rules independently, behavior will drift and retries may act after authority changes.

## Decision

Centralize readiness, authority, consent, budget, cost, idempotency, capability, and execution-transition decisions in deterministic services owned by the PAR control plane.

Evaluate authority when work is planned or resumed and immediately before each external side effect. An allowed decision creates a short-lived, exact-scope execution grant bound to tenant, agent, execution, step, capability, target, content hash, policy, consent, skill, budget reservation, and expiry. Adapters reject calls without a valid matching grant.

Models may extract, rank, plan, summarize, and draft, but their outputs are untrusted proposals. They cannot grant permission, change verified facts, enlarge consent, select a mode, adjust budget, enable a provider capability, or perform a state transition. Deterministic validation and owner commands mediate every persisted change.

Unaccepted product configuration fails closed. In particular, architecture does not invent weekly reset semantics, monetary caps, always-confirm actions, provider catalogs, or fallback behavior.

## Consequences

- Interactive and background execution use the same decisions and reason codes.
- Stored versions, inputs, configuration, and clock allow decisions to be explained and reproduced.
- Revocation and limit changes invalidate unused grants and stop work at safe checkpoints.
- Provider adapters have a final narrow enforcement obligation but do not own policy.
- A control-plane outage blocks new side effects rather than degrading to unchecked execution.

## Alternatives considered

- Enforce rules only in UI or routes: rejected because schedules, retries, and workers bypass those paths.
- Let each skill interpret policy: rejected because versions and semantics would drift.
- Let a model decide whether an action is safe: rejected because authorization must be deterministic, inspectable, and fail closed.
- Authorize only at workflow start: rejected because consent, policy, facts, connection health, and budget can change before a later step.

## Verification

The control-plane contract is defined in the [system overview](../system-overview.md) and [messaging and execution](../messaging-and-execution.md). Architecture criteria ARC-020 through ARC-025 verify determinism, fail-closed behavior, and adapter enforcement.
