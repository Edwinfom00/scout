# Event-driven architecture, durable execution, and realtime

Status: **Established for M0.2**; realtime topics extended by M0.8 and M0.10.

For M0.5 mission kinds, agent/session/mission lifecycle, memory-first planning, scheduling, Tool Registry, concurrency, and recovery contracts, see the [Agent Runtime specification](agent-runtime.md), whose execution-state diagram refines the earlier generic lifecycle. This document remains authoritative for shared event envelopes, transactional publication, external-action idempotency, and realtime transport.

## Messaging roles

Scout distinguishes three message types:

- a **command** requests one owning module to decide and possibly change state;
- a **domain event** states a committed business fact in past tense;
- a **realtime projection** notifies an authorized client that durable state has advanced.

Events decouple follow-up work; they do not replace direct queries that need an immediate answer, grant authority, or serve as the only record of execution state.

## Event envelope

```text
EventEnvelope.v1 {
  eventId
  eventType
  schemaVersion
  occurredAt
  producerModule
  aggregateType
  aggregateId
  aggregateVersion
  tenantScope: global | tenant
  tenantId?: present only for tenant scope
  correlationId
  causationId
  traceId
  payload
}
```

Payload schemas are immutable after publication. Breaking changes use a new schema version. Sensitive content is represented by stable references or hashes when consumers can reload it under authorization.

## Transactional publication and consumption

```mermaid
sequenceDiagram
    participant C as Command handler
    participant DB as PostgreSQL
    participant O as Outbox dispatcher
    participant T as Trigger.dev task
    participant M as Owning module

    C->>DB: Commit aggregate change + outbox event
    O->>DB: Claim undelivered event
    O->>T: Dispatch with eventId
    T->>DB: Claim inbox/eventId
    T->>M: Execute idempotent application use case
    M->>DB: Commit result + next events/checkpoint
    T->>DB: Mark inbox result
```

Delivery is at least once. Consumers must deduplicate by `eventId` and make domain changes idempotent. Ordering is guaranteed only within one aggregate version sequence; consumers must tolerate delayed events and reject or defer impossible version gaps.

The database outbox is the handoff source of truth. Trigger.dev provides durable dispatch, schedules, retries, and long-running execution; its run history does not replace Scout's execution, checkpoint, budget, action-history, or audit records.

## Durable execution model

An external or autonomous workflow uses this state model:

```text
planned -> authorized -> queued -> running
running -> waiting_provider | waiting_user | paused | retry_scheduled
running -> completed | partially_completed | failed | cancelled
waiting_* | paused | retry_scheduled -> authorized -> queued
```

`authorized` is reevaluated on resume and before each side effect. Terminal state names are explicit; partial completion is never collapsed into success.

Every execution stores:

- tenant, agent, initiating actor or schedule, mode, and correlation IDs;
- immutable goal and input snapshot or protected references;
- policy, consent, skill, template, CV, and opportunity versions used;
- estimated cost class and autonomous-time reservation;
- ordered steps, dependencies, status, attempt count, and retry classification;
- checkpoints with validated outputs and next safe action;
- external action claims, idempotency keys, provider receipts, and outcomes;
- time consumed, internal cost facts, failure reason, and user intervention state.

## Execution lifecycle

1. **Plan.** A registered skill creates bounded steps from validated inputs. AI planning may propose steps, but deterministic validation checks the skill schema, allowed capabilities, escalation rules, and boundedness.
2. **Reserve.** Budget and cost modules atomically reserve enough capacity to reach the next safe checkpoint. Work does not start if that reservation cannot be made.
3. **Authorize.** The control plane evaluates readiness, mode, policy, consent, connection scope and health, current target facts, skill version, budget, idempotency, and operator controls.
4. **Dispatch.** The execution module persists state and asks the Trigger adapter to enqueue the exact execution and step.
5. **Run.** The worker reloads current tenant and execution state. It never trusts the Trigger payload as authority.
6. **Checkpoint.** Validated output, time use, budget consumption, and next state commit atomically where possible.
7. **Act.** Immediately before a side effect, claim the idempotency key and obtain a short-lived execution grant. Record the provider receipt before releasing the claim.
8. **Recover.** Classify failure, retry only eligible steps with bounded backoff, or pause for the user. Reauthorization is mandatory after policy, consent, mode, capability, or budget changes.
9. **Finish.** Completion requires every required step to have a durable accepted outcome. Release unused reservation and emit the terminal event.

## Centralized enforcement

All interactive and background paths call the same services:

- `ReadinessService` for onboarding gates;
- `AuthorityService` for mode, policy, consent, connector scope, and escalation;
- `BudgetService` for time reservation and accounting;
- `CostGuard` for internal token, provider, concurrency, retry, quota, and kill-switch limits;
- `IdempotencyService` for action claims and outcome history;
- `CapabilityRegistry` for enabled, verified provider operations;
- `ExecutionStateMachine` for legal transitions.

Later milestones assigned these services to modules: `ReadinessService` is Onboarding's readiness composition; `AuthorityService` is the central policy decision ([M0.6](trust-security/policy-and-approval.md)); `BudgetService` is Budget and Cost; `CostGuard` is the Foundation Cost Guard module plus tenant envelopes in Budget and Cost ([M0.7](economics/README.md)); `CapabilityRegistry` is Tool Registry resolution over Provider Registry verification and health ([M0.8](integrations/README.md)); `ExecutionStateMachine` is the Execution module ([M0.5](agent-runtime.md)).

These services return stable decision codes and evidence; they do not call models. A route, schedule, skill, or adapter may narrow behavior but cannot bypass or broaden a decision.

The five-hour product limit is a hard upper bound. The exact reset rule remains **Proposed**, and internal monetary thresholds remain **Open**. Until accepted configuration exists, autonomous work that depends on it is disabled rather than assigned an invented default.

## Event catalog

Status: names marked **Established** are fixed by an accepted milestone. Names marked **Proposed** identify committed facts that existing consumers already depend on; the fact is required, the exact name and payload are fixed at implementation and must follow `EventEnvelope.v1`.

| Event | Producer | Consumers | Status |
|---|---|---|---|
| `OpportunityCanonicalized.v1`, `OpportunityStateChanged.v1` | Opportunity Index (GDE) | Matching, Intelligence invalidation, event-driven missions | Established (M0.2, M0.4) |
| `QuotaPeriodOpened` | Budget and Cost | Execution re-admission scan | Established (M0.7) |
| `TenantEntitlementChanged` | Entitlements | Budget and Cost, Execution, Audit | Established (M0.7) |
| `OnboardingStageCompleted.v1` | Onboarding | Conversation (presence), Audit | Established (M0.10) |
| `AgentActivated.v1` | Identity | Agent Persona, Conversation, Notifications, Execution, Audit | Established (M0.10) |
| `AgentPersonaDrafted.v1`, `AgentPersonaActivated.v1`, `AgentPersonaChanged.v1` | Agent Persona | Onboarding, Conversation, Context Compiler cache, Audit | Established (M0.10) |
| `ExecutionStateChanged.v1` | Execution | Conversation (presence, briefing), Notifications, Audit | Proposed name |
| `InterventionRequested.v1`, `InterventionResolved.v1` | Execution | Notifications, Conversation (presence) | Proposed name |
| `ConsentChanged.v1` (granted, narrowed, revoked; includes AI processing consent) | Consent | Execution, Connections, Onboarding, Notifications, Audit | Proposed name |
| `DelegationPolicyChanged.v1` (approved, review required) | Delegation | Execution, Onboarding, Notifications | Proposed name |
| `ConnectionStateChanged.v1` | Connections | Execution, Tool Registry, Notifications | Proposed name |
| `KillSwitchChanged.v1` | Control plane operator controls | Execution, Notifications, Audit | Proposed name |
| `ResourceSuspensionChanged.v1` | Budget and Cost | Execution, Notifications, Conversation (presence) | Proposed name |
| `MemoryChanged.v1` (recorded, corrected, deleted) | Intelligence | Cache and context invalidation, Conversation, Matching | Proposed name |
| `RecommendationIssued.v1` | Matching | Notifications | Proposed name |
| `TenantDeletionRequested.v1` | Identity | Every PAR owner's deletion handler | Proposed name |

GDE events are global-scope; every other event is tenant-scope. No consumer may depend on an event that is absent from this catalog; adding one updates this table.

## Idempotency contract

For an external action, the key is deterministically derived from tenant, capability, canonical target, content or payload hash, and logical action occurrence. The action-history claim transitions atomically through `claimed`, `submitted`, and a terminal outcome.

On retry:

- a terminal successful record returns its stored result without calling the provider;
- a submitted but unknown record triggers provider reconciliation when supported, never blind replay;
- an expired pre-submission claim may be reclaimed under a recorded attempt;
- a changed target or content produces a different key and requires fresh authority.

## Realtime communication

Server-Sent Events (SSE) is the established initial server-to-client transport; normal HTTPS commands remain client-to-server. Polling is the fallback. This meets Scout's one-way progress and revocation-notice needs without introducing a bidirectional socket authority channel.

Realtime topics are projections of committed state:

| Topic | Projects | Status |
|---|---|---|
| `executions` | Mission and execution state, step progress, interventions, waits, retries, terminal outcomes | Established (M0.5) |
| `connections` | Connection state, health, scope changes, subscription lapse | Established (M0.8) |
| `provider-status` | Provider-wide degradation for providers the tenant uses | Established (M0.8) |
| `presence` | Agent presence state and reason | Established (M0.10) |
| `notifications` | Notification created, updated, resolved | Established (M0.10) |
| `budget` | Time used and remaining, blocked reasons, reset time when accepted | Projection established (M0.2, M0.7); topic name Proposed |
| `opportunities` | Opportunity refresh state for the tenant's private recommendations | Projection established (M0.2); topic name Proposed | A subscription is authenticated, tenant-scoped, and audience-filtered. The server sends monotonic projection versions and a cursor. On reconnect, the client requests events after its cursor; if the cursor is unavailable, it reloads the durable projection.

Realtime messages contain no secrets and cannot mutate state. UI optimism is visibly pending until the command's committed projection arrives.

## Cancellation, revocation, and pausing

- New work stops as soon as a mode, policy, consent, connection, budget, or operator control narrows authority.
- Queued dispatches remain harmless because the worker reauthorizes on start.
- Running steps observe cancellation at defined safe checkpoints. A provider call that cannot be cancelled is reconciled before retry.
- User waiting time and provider waiting time are represented separately from active execution so the accepted budget-accounting policy can classify them.
- Resumption creates a new authorization decision; old grants are not reused.

## Failure matrix

| Failure | Classification | Required behavior |
|---|---|---|
| Trigger dispatch unavailable | Retryable infrastructure | Keep outbox pending, apply bounded retry, show delayed state |
| Worker dies after provider accepts action | Ambiguous side effect | Reconcile by idempotency key/provider receipt; never submit blindly |
| Database commit fails after provider response | Ambiguous side effect | Preserve provider idempotency reference, retry reconciliation, do not report completion |
| Policy or consent revoked mid-step | Authority changed | Finish only unavoidable in-flight call, pause at safe checkpoint, record completed effect |
| Budget reservation exhausted early | Limit reached | Stop before next side effect, checkpoint, release/settle reservation, pause |
| Event delivered twice | Expected delivery property | Inbox and domain idempotency return the prior outcome |
| Events arrive out of aggregate order | Ordering gap | Defer or reload current aggregate; do not apply stale transition |
| SSE disconnects | Presentation failure | Continue work, reconnect by cursor or poll durable state |
| Provider rate limit opens circuit | Provider degradation | Honor retry-after and bounded retries; use an approved compatible fallback or pause |

## Observability and audit

Correlation IDs connect request, event, execution, provider call, audit fact, and realtime projection. Logs are structured, redact secrets and private content, and separate user-visible explanations from restricted operational diagnostics. Metrics must avoid tenant or opportunity-cardinality labels that leak data or destabilize telemetry.

Every external action audit fact includes the actor, agent, tenant scope, mode, evaluated policy and consent versions, skill version, capability, target reference, idempotency key, outcome, time use, and cost class required by M0.1.
