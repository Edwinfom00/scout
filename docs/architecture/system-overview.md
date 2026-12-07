# System overview

Status: **Established for M0.2**. Later milestones refine, and do not contradict, these boundaries; see the [architecture map](README.md).

## Architectural objective

Scout is one product system with two data-sensitivity domains:

- the **Global Discovery Engine (GDE)** acquires, normalizes, verifies, deduplicates, and refreshes non-personal opportunity facts for reuse across tenants;
- the **Personal Agent Runtime (PAR)** holds one tenant's evidence, preferences, judgments, delegation, executions, and learning, and may read published global facts without exposing private state back to the GDE.

A shared **Authority and Execution Control Plane** is a logical part of the PAR. It is the only path to autonomous scheduling and external side effects. It centralizes rules that must not vary by route, skill, provider, or model.

These are logical boundaries in a modular monolith, not independently deployed microservices. [ADR 0002](decisions/0002-modular-monolith-and-runtime-boundaries.md) records that choice.

## System context

```mermaid
flowchart LR
    U[Career seeker] -->|HTTPS commands and reads| W[Scout web application]
    W -->|tenant-private use cases| PAR[Personal Agent Runtime]
    W -->|public opportunity reads| GDE[Global Discovery Engine]
    GDE -->|published opportunity facts only| PAR
    PAR --> C[Authority and Execution Control Plane]
    C -->|authorized execution request| X[Durable execution]
    X -->|native source adapters| JS[Job sources]
    X -->|scoped actions| CT[Connected tools]
    X -->|bounded inference| AI[Model provider]
    GDE -->|source retrieval| JS
    GDE -->|approved fallback only| FS[Fallback search]
    GDE --> DB[(Neon PostgreSQL)]
    PAR --> DB
    C --> DB
    X --> DB
    W -. status stream .-> U
```

Arrows show allowed logical calls, not deployment units. All storage access uses owning module repositories; no UI, handler, skill, or provider adapter queries another module's tables directly.

## Trust and ownership boundaries

| Boundary | May enter | Must not enter |
|---|---|---|
| Browser to application | Session credential, untrusted input, opaque public identifiers | Trusted tenant ID, connector secret, provider credential, internal policy decision |
| GDE | Public or licensed opportunity facts, source provenance, retrieval state, non-identifying aggregate source health | Profile, CV, target, match, note, consent, policy, action, outcome, learned signal, private source association |
| PAR | Authenticated tenant context and private career state | Another tenant's private state or an unverified authority grant |
| Control plane | Versioned policy facts, consent grants, mode, budget reservation, capability state, action history | Model-authored permission, client-authored ownership, implicit provider scope |
| Provider adapter | Minimum validated request required for one capability | Whole tenant context, unrelated evidence, raw secrets in logs or model prompts |
| Realtime channel | Authorized projections of committed state | Commands, authority grants, secrets, or uncommitted provider output |

## Global Discovery Engine contract

The GDE owns source planning, source records, canonical opportunities, provenance, freshness, verification state, deduplication, and non-identifying source health.

Its published read model exposes stable opportunity identifiers and normalized facts. It does not rank for a user, store a user's discovery query, or record who viewed, saved, dismissed, or acted on an opportunity. User-supplied records enter the global index only after the discovery module proves they are public, removes private association, and records acceptable provenance; otherwise they remain private inputs to the PAR.

The GDE emits facts such as `OpportunityCanonicalized.v1` and `OpportunityStateChanged.v1`. It never subscribes to private match, action, or learning events.

## Personal Agent Runtime contract

The PAR owns onboarding, professional evidence, CVs, targets, geography, templates, connections metadata, private matches, intelligence, delegation, budgets, executions, and user-visible audit history.

Each use case begins with authenticated context resolved on the server:

```text
ActorContext {
  actorId
  tenantId
  agentId
  sessionId
  requestId
}
```

`tenantId` and `agentId` come from trusted identity state, never request payloads. The PAR may refer to an opportunity by the GDE's stable identifier and snapshot the facts used for an action. It cannot mutate GDE records except through an explicit discovery command.

## Authority and Execution Control Plane

Before work starts and again immediately before every external side effect, the control plane evaluates:

```text
AuthorizationDecision = evaluate(
  actor, agent, mode, onboardingReadiness,
  policyVersion, consentSnapshot, capability,
  skillVersion, targetSnapshot, budgetReservation,
  idempotencyKey, currentTime
)
```

The result is `allow`, `deny`, or `requires-user`, with stable reason codes and the evaluated versions. Only `allow` can produce a short-lived execution grant bound to the exact tenant, execution, capability, target, content hash, policy, consent, skill, budget reservation, and expiry. Models, clients, skills, and adapters cannot create or broaden a grant.

## Dependency direction

```mermaid
flowchart TD
    E[Pages, routes, handlers, schedules] --> A[Application use cases]
    A --> D[Domain modules and deterministic services]
    A --> P[Declared ports]
    P --> AD[Infrastructure and provider adapters]
    AD --> V[Frameworks, database, Trigger.dev, vendors]
    D -. domain events .-> A
```

Dependencies point inward. Adapters implement ports declared by the owning module. Domain modules do not import framework, database, Trigger.dev, model, or vendor SDK types.

## System invariants

1. No private data crosses into the GDE or another tenant.
2. No external side effect occurs without a current deterministic execution grant and idempotency check.
3. No model output changes identity, verified facts, consent, policy, mode, or budget directly.
4. Every durable execution pins immutable input, policy, consent, skill, and relevant provider-capability versions.
5. Every committed state transition is recoverable from durable records; realtime delivery may be lost without losing truth.
6. Provider unavailability reduces capability but never bypasses evidence, consent, authority, or budget checks.
7. An execution is not reported complete while any required step is failed, blocked, unknown, or only acknowledged by an uncommitted provider response.

## Boundary failure scenarios

| Scenario | Required behavior |
|---|---|
| A handler receives another tenant's identifier | Resolve ownership from authenticated context; return a non-enumerating not-found or forbidden outcome; audit the denied attempt |
| Private data is proposed for GDE ingestion | Reject or quarantine before canonicalization; record a redacted diagnostic; do not emit a global event |
| Policy or consent changes during execution | Invalidate unused grants; stop queued work and pause running work at its next safe checkpoint |
| GDE is unavailable | Preserve PAR data and current private work; show cached facts with freshness; block actions that require a current primary-source check |
| PAR is unavailable | GDE refresh may continue, but no personal match, external action, or private realtime delivery occurs |
| Realtime delivery fails | Client reconnects with a cursor or polls durable status; execution continues independently |

## Open product inputs preserved by the architecture

The initial native sources, fallback providers, connector catalog, always-confirm actions, retention periods, weekly reset semantics, monetary caps, and model fallback rules remain **Open** or **Proposed** in M0.1. Capability registries and policy data represent these choices, but M0.2 does not select their values.
