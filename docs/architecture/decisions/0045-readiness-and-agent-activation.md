# 0045: Onboarding stage 10, readiness and agent activation

Status: **Accepted**
Date: 2026-12-14

## Context

[ADR 0044](0044-agreement-stage.md) completed stage 9, so stage 10 is the last step of the [onboarding journey](../agent-experience/onboarding-journey.md#9-stage-10-activation). Its exit condition is that `ReadinessService` returns `ready` and the agent moves from `provisioned` to `ready` ([agent lifecycle](../agent-runtime.md#agent-lifecycle)). Neither existed. The persistent agent record and `ReadinessService` belong to the M1 remainder, which has not started, and tenant membership does not exist ([ADR 0003](0003-persistent-agent-identity-and-tenant-isolation.md)). DEC-023 (whether a declined AI processing consent can reach activation) is **Proposed (no)**. On 2026-12-14 the user asked for the last onboarding step and chose full activation with a minimal agent record, and a fail-safe denial for declined AI consent.

## Decision

| Concern | Choice |
|---|---|
| Agent record | Identity owns two new tables. `agent` holds one row per user (`agent_user_unique`). `agent_state_transition` is append-only: `position` per agent (unique with `agent_id`, so concurrent writers cannot both commit the same step), `from_state`, `to_state`, `reason`, `evidence`, `readiness_fingerprint`, and `session_id`. Checks require the first transition to have no `from_state`, closed state and reason values, and evidence with a 64-hex fingerprint on exactly the transitions to `ready`. A trigger refuses updates on both tables (migrations `0026`, `0027`). Rows are keyed by `user_id` like every other private table until tenant membership exists |
| Agent state | The current state is the last transition's `to_state`. No row means `not_provisioned`. The agent is provisioned lazily, by the first activation attempt, with a `provisioned` transition at position 1. Only `provisioned → ready` with reason `readiness_passed` is built. Pause, suspension, resume, and deletion stay with the M1 remainder |
| Readiness | `evaluateReadiness` in `src/modules/onboarding/server/readiness.ts` is the `ReadinessService`: a pure function over owner state, with no persona field and no client input. Twelve gates in journey order: base notice, AI consent, persona, professional profile, validated CV, geography, career objectives, tool connections, working mode, delegation policy, agreement, agent. Each failure gives a stable reason code and the stage that resolves it. A gate whose state passes still fails when its proof (the owner's record id, or version and content hash) is missing. Tool connections need a decision but no proof (BR-003) |
| Declined AI consent | Denied with `ai_consent_declined` as a fail-safe default while DEC-023 is Proposed. Stage 1 stays complete, because its exit condition is a recorded decision (ADR 0026). Readiness, not progress, blocks activation. DEC-023 is not resolved by this choice |
| Evidence | A ready decision carries the proof references in gate order and a SHA-256 fingerprint over the journey version and those references. The same inputs give the same decision and fingerprint (ARC-020). Persona appears only as its version id in the evidence (ARC-223), never as an input to the decision (ARC-221, AXP-004) |
| Activation command | `activateAgent()` takes no input. It checks the session, loads the journey state, requires stage 10 to be unlocked, evaluates readiness, and only on `ready` calls Identity's `activateAgentForSubject` with the evidence. Identity refuses evidence without a fingerprint or references, refuses any state other than `provisioned`, and answers a repeat activation with the committed `ready` state instead of writing again. Stable errors: `unauthenticated`, `stage_locked`, `not_ready` (with reason codes), `agent_unavailable`, `store_unavailable`. `identity.agent_activated` is logged like the other modules' changes; no outbox exists yet |
| Progress | `activation` is `active` when the agent is `ready`, `paused`, or `suspended`, which completes stage 10 and ends the journey. Stage 10 is available whenever stage 9 is. A later change to an earlier stage makes that stage current again but does not undo activation: the agent's state changes only through Identity transitions |
| Screen | Stage 10 shows a header named for the agent, the readiness checklist with pass or fail per gate and the reason for each failure, a "change decision" control for a declined AI consent, a draft notice when the accepted agreement is a draft, and an activation panel restating what activation records, the working mode, and that no external action starts. After the commit returns, a short sequence plays: the avatar appears, then four lines introduce the agent, restate the mode, say it stays idle because no missions exist, and say raising authority needs another explicit choice. It can be skipped, shows everything at once under reduced motion, and decides nothing. Continuing refreshes the journey, which shows the receipts with an activation receipt and fingerprint |

## Consequences

- FR-027 and ARC-223 are met in development. Production still cannot activate an agent, because DEC-020 keeps the agreement unavailable there.
- A user who declined AI processing reaches stage 10 but cannot activate until they allow it. If DEC-023 is decided otherwise, only the `ai_consent` gate rule changes.
- The persona lifecycle stays `draft`. The persona version that was confirmed at activation is recorded in the evidence.
- No mission, schedule, or workspace exists, so an active agent is idle. Readiness is not rechecked after activation until pause, resume, and side-effect authorization are built.
- When tenant membership arrives, `agent` gains `tenant_id` and the M1 remainder migrates the rows.

## Alternatives considered

- **Readiness only, with no agent record.** Rejected by the user: stage 10 could never complete.
- **A mutable `state` column on `agent`.** Rejected: every authority-bearing record in Scout is append-only, and the transition history is the audit trail for activation.
- **Provisioning the agent at sign-up or at stage 0.** Deferred to the M1 remainder with tenant membership. Provisioning on first activation keeps onboarding reads free of writes.
- **Activating optimistically and playing the sequence before the commit.** Rejected by [ADR 0012](0012-agent-identity-persona-and-experience.md).

## Verification

`agent-service.test.ts` covers lazy provisioning, the recorded `ready` transition with evidence and session, idempotent repeats, refused evidence, refusal from a non-`provisioned` state, a concurrent writer winning the position, an unavailable store, and a failed event delivery. `readiness.test.ts` covers a ready decision, determinism, fingerprint changes, every denial reason and its stage, the declined-consent denial, the missing mode, missing proof, optional tool connections, agent states, and journey order. `onboarding-progress.test.ts` covers stage 10 availability, completion, and later invalidation of an earlier stage. `activation-boundaries.test.ts` checks the action's order (session, journey, unlocked stage, readiness, then Identity), that it takes no client input, and that readiness files contain no persona field. Migrations `0026` and `0027` were generated and checked with `drizzle-kit check` and not applied.
