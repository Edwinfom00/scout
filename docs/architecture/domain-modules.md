# Domain modules and dependency rules

Status: **Established through M0.10**. Physical source paths remain **Proposed** until an implementation milestone initializes the application.

## Module model

Each module owns its domain vocabulary, invariants, public commands and queries, emitted events, persistence access, and boundary validation. A module exposes a small public surface; deep imports and cross-module table access are forbidden.

| Context | Module | Owns | May depend on |
|---|---|---|---|
| Foundation | Identity | Account-to-tenant membership, sessions, persistent agent association; the agent record and its append-only state transitions ([ADR 0045](decisions/0045-readiness-and-agent-activation.md)) | Better Auth port, audit port |
| PAR | Onboarding | Journey version, stage progress and invalidation, gate state, readiness composition | Identity, consent, agent persona, profile, CV, targeting, geography, delegation queries |
| PAR | Workspace | Nothing: presentation-only composition of the signed-in overview ([ADR 0046](decisions/0046-interim-workspace-overview.md)), interim until recommendations, activity history, and presence exist | Identity, onboarding, agent persona, consent, delegation, connections queries |
| PAR | Agent Persona | Versioned persona (name, avatar, accent color, personality preset, language, introduction), persona lifecycle | Identity query, capability and entitlement queries for introductions, audit port |
| PAR | Conversation | Agent sessions, conversation turns, context anchors, conversation-originated command proposals, closed intent registry, presence projection | Owner public queries, Intelligence context compilation, agent persona query, Execution and Notifications projections, audit port |
| PAR | Notifications | Notification records, inbox state, per-class preferences, channel delivery | Committed events from owners, notification channel ports, audit port |
| PAR | Professional Profile | Structured history, skills, evidence links, validation state | File artifact references, audit port |
| PAR | CVs and Files | Artifact metadata, extraction, CV versions, validation issues. CV versions are implemented as `src/modules/resume/` ([ADR 0033](decisions/0033-validated-resume-stage-backend.md), rendering in [ADR 0034](decisions/0034-resume-design-and-pdf-layout-engine.md)) | Upload and extraction ports, profile commands and trusted profile reads, AI consent query for assisted wording |
| PAR | Targeting | Roles, seniority, employment, compensation, exclusions, the ISO 4217 currency reference table, and the `career-fit.1` contract ([ADR 0039](decisions/0039-career-objectives-stage.md)) | Identity, audit port |
| PAR | Geography | Place references, radii, polygons, remote and relocation rules, declared work authorization, geographic fit and prefilter contracts ([ADR 0037](decisions/0037-geographic-targeting-stage-backend.md)) | Identity, `PlaceDirectory` place-data port, audit port |
| PAR | Connections | Tool connection decisions with authorized access per tool ([ADR 0041](decisions/0041-tool-connections-stage.md)); connection metadata, OAuth lifecycle, granted scopes and capability sets, credential references, provider subscriptions and cursors, per-connection rate buckets, health, connector webhook inbox, revocation | Connected-tool port, Provider Registry query, consent commands, audit port |
| PAR | Templates | Versioned content, variables, preview rules, and mode eligibility ([ADR 0042](decisions/0042-autonomy-boundaries-and-templates.md)) | Profile query, delegation query |
| GDE | Discovery | Source plan, retrieval, fallback decision, refresh requests; implemented as the source registry, adapters, and sync runs ([ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) | Source and fallback ports, opportunity-index commands |
| GDE | Opportunity Index | Source records, canonical opportunities, provenance, freshness, deduplication ([ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) | Audit/operations port only; Geography's tenant-free `server/place-data.ts` for place resolution (pinned exception, ADR 0048) |
| PAR | Matching | Private scores, reasons, concerns, recommendation state, proactive `Recommendation` records (M0.10); search runs, evaluations, user opportunity state, and explicit feedback with learned signals until Intelligence exists ([ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) | Published opportunity reads and discovery refresh command, profile, target, geography, consent inference, identity agent, and budget queries, intelligence queries |
| PAR | Intelligence | Private memory, provenance, feedback, outcomes, inferences, corrections, private cache, retrieval, context manifests, and consolidation | Profile evidence references, published opportunity reads, skills query, audit port |
| PAR | Skills | Immutable platform and tenant-private skill versions, candidates, evaluation metadata, activation, and compatibility | Capability registry query, intelligence evidence query |
| PAR control | Delegation | Modes and action-class boundary records ([ADR 0042](decisions/0042-autonomy-boundaries-and-templates.md)); generated policy versions and hash-bound approvals ([ADR 0043](decisions/0043-delegation-policy-generation-and-approval.md)); action-class authority, escalation rules | Identity, consent, readiness queries |
| PAR control | Consent | Legal document versions and agreement acceptances ([ADR 0023](decisions/0023-legal-agreement-consent-and-gates.md)), AI processing consent, connector and action-class grants, narrowing, revocation | Connections query, Provider Registry data-eligibility query, audit port |
| PAR control | Budget and Cost | Quota periods, usage segments, tenant usage ledger, tenant reservations, settlement, credits, resource suspensions, tenant internal envelopes; implemented in `src/modules/budget/` for the weekly autonomous-time ledger only ([ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) | Entitlements query, Cost Guard commands, clock and cost-policy ports, audit port |
| Foundation | Cost Guard | Shared, provider, operator, and global spend ledgers, price book, provider budgets, global cap allocations, degradation level | Clock and cost-policy ports, audit port |
| Foundation | Entitlements | Versioned plans, closed feature/entitlement registry, tenant entitlement assignments, entitlement decisions, disabled billing inbox | Identity query, audit port |
| PAR control | Execution | Versioned missions, occurrences, schedule intent, plans, Trigger.dev dispatch, checkpoints, retries, cancellation, idempotency, audit linkage | Delegation, consent, budget, skills, intelligence queries, capability registry, Trigger port, audit port |
| PAR control | Tool Registry | Provider-agnostic capability contracts, adapter bindings, deterministic binding resolution, normalized tool schemas and outcomes | Capability-specific provider ports, Provider Registry and Connections queries, configuration |
| Foundation | Provider Registry | Provider descriptors, adapter versions, verification records, provider data eligibility, provider health, circuit state, app-level rate buckets | Clock and configuration ports, audit port |
| Cross-cutting | Audit | Append-only security and activity facts, user projections | Clock only; accepts sanitized records from all modules |

The table lists permitted domain dependencies, not blanket access. Consumers use public queries or commands. Cycles are resolved by application orchestration or events, never mutual internal imports.

## Public module contract

Every implemented module must document:

```text
ModuleContract {
  commands: validated requests that may change owned state
  queries: read-only projections with explicit audience and tenant scope
  events: versioned facts published after commit
  errors: stable expected outcome codes
  invariants: rules enforced inside the boundary
  owner: migration and operational ownership
}
```

Command handlers return explicit success or expected failure results. Framework exceptions and vendor errors are translated at adapters. Public contracts use domain identifiers and schemas, not ORM records or vendor SDK types.

## Dependency rules

1. Delivery entrypoints are thin: authenticate, validate transport input, call one application use case, and translate its result.
2. Application use cases orchestrate modules and transactions but do not reimplement module invariants.
3. Domain services are pure or deterministic when their responsibility is authorization, validation, accounting, deduplication, or state transition.
4. Infrastructure implements declared ports. Domain and application code never imports adapter implementations.
5. A module may read another module only through its public query. It may request a change only through its public command.
6. Events communicate committed facts and must not be used for a synchronous answer required to finish the originating transaction.
7. Shared utilities contain technical primitives only. Product rules remain in an owning domain module.
8. The GDE cannot depend on PAR modules. PAR modules may consume the GDE's published opportunity query and event contracts.
9. The Audit module is a sink, not an orchestration bus or alternate source of canonical business state.
10. Background tasks call the same application use cases as interactive entrypoints; they do not gain privileged write paths.

## Deterministic decision services

The following decisions must be reproducible from stored inputs, versions, and time:

- onboarding readiness;
- profile and CV blocking-state evaluation;
- opportunity freshness and Autopilot eligibility;
- mode, policy, consent, and connector-scope authorization;
- budget reservation, consumption, and exhaustion;
- idempotency-key derivation and action-history lookup;
- execution state transitions and retry eligibility;
- skill compatibility and required escalation;
- whether fallback discovery is eligible after native/index coverage assessment.

AI may extract, classify, rank, summarize, or draft, but its output is an untrusted proposal. A schema validator and deterministic service decide whether that proposal may update owned state or proceed. Store the model request class, model configuration identifier, input evidence references, output, validation result, and prompt/template version needed for explanation and controlled replay. Exact prompts and model choices are configuration, not domain contracts.

## Cross-context contracts

### Published opportunity

```text
PublishedOpportunity.v1 {
  opportunityId
  canonicalFacts
  sourceSummaries[]
  verificationState
  freshnessState
  retrievedAt
  version
}
```

The contract contains no tenant, agent, query, match, or activity field.

### Private opportunity reference

```text
PrivateOpportunityReference {
  tenantId
  agentId
  opportunityId
  observedOpportunityVersion
  privateState
  privateMatchExplanation
}
```

The PAR stores the observed version so an action can prove which global facts it evaluated. Before a side effect, the execution use case requests current verification when M0.1 requires it.

### External action request

```text
ExternalActionRequest {
  tenantId
  executionId
  stepId
  capability
  targetSnapshot
  contentHash
  skillVersion
  idempotencyKey
}
```

The request is inert until the control plane attaches a valid execution grant. Provider adapters reject requests without one.

## M0.3 intelligence service ownership

M0.3 adds no new deployable service or vendor boundary. The Intelligence Cache and Context Compiler are logical application services inside existing owners:

- the GDE owns public memory, public knowledge derivation, public embeddings, public cache entries, and public processing checkpoints associated with discovery and the Opportunity Index;
- the PAR Intelligence module owns all tenant-private memory, learning signals and proposals, private embeddings, private cache entries, private retrieval, context manifests, and consolidation;
- the Skills module owns immutable platform skill releases, tenant-private skill candidates and versions, evaluation results, activation, compatibility, and procedural checkpoints;
- the Execution module continues to own execution orchestration, durable step checkpoints, retry, cancellation, grants, action idempotency, and recovery state.

Application use cases may compose owner queries into a Context Compiler request, but the compiler cannot read owner tables directly or persist into another owner. GDE code never invokes the private compiler or consumes private learning events. The detailed contracts are in the [persistent intelligence architecture](intelligence/README.md).

## M0.5 agent runtime ownership

The Execution module composes mission triggers, skill references, Intelligence context manifests, and control-plane decisions through public contracts; it does not own those modules' records. The Scheduler is an Execution capability using Trigger.dev wake-ups and the transactional outbox, not an independent authority or source of truth. The Tool Registry resolves capability contracts to verified adapters but does not own connection credentials, consent, policy, budget, or provider-specific domain rules. See the [Agent Runtime specification](agent-runtime.md) for lifecycles, scheduling, planning, and recovery.

## M0.7 economics ownership

Budget and Cost (PAR) owns tenant quota, metering, tenant ledger, reservations, envelopes, and suspensions. Cost Guard (Foundation) owns shared, provider, operator, and global spend ledgers, the price book, provider budgets, the global cap, and degradation level; it holds no tenant identity, so both the GDE and PAR may depend on it without violating the GDE-to-PAR rule. Execution requests reservations and reports usage segments through Budget and Cost commands, which in turn hold provider and global allowances through Cost Guard. Entitlements owns plans and assignments; it exposes decisions to the central policy decision and Budget and Cost but grants no authority. GDE work reserves against Cost Guard shared scopes only. See [economics and resource management](economics/README.md).

## M0.8 integration ownership

Provider Registry (Foundation) owns provider-wide facts and holds no tenant identity, so GDE discovery, PAR inference, and connected-tool adapters can all consult it without violating the GDE-to-PAR rule. Connections (PAR) owns everything tenant-specific about a connection, including subscriptions, cursors, per-connection rate buckets, and the connector webhook inbox. CVs and Files owns pending artifacts, upload callbacks, quarantine, signed access, and storage deletion. The Tool Registry resolves bindings from Provider Registry and Connections queries but grants no authority; verification and enabled state for providers now live in Provider Registry, while capability contracts stay in the Tool Registry. See [integrations](integrations/README.md).

## M0.10 agent experience ownership

Agent Persona owns presentation only. It has no dependency path to Delegation, Consent, Budget and Cost, Execution authority, Matching, or Notifications scheduling, and no decision service reads it; Conversation and the Context Compiler read the active persona as a low-priority style input. Conversation owns agent sessions (unassigned in M0.5), turns, anchors, the closed intent registry, conversation-originated command proposals, and the presence projection; it calls owner commands only after an explicit bound user control and never decides authority. Notifications projects committed facts into classed notifications and delivers them through channel ports; only the in-app channel is established. Onboarding gains stage progress and composes AI processing consent and persona confirmation into readiness. See [agent identity and experience](agent-experience/README.md).

## Proposed physical organization

When implementation is authorized, use feature-owned modules under a source root, with explicit `public` or index exports and separate entrypoint and adapter areas. Do not create empty layer folders. The exact path layout is intentionally deferred until framework initialization, while the logical ownership in this document is binding.

## Failure scenarios

| Failure | Boundary response |
|---|---|
| Circular module need | Move orchestration to an application use case or publish a committed event; do not add mutual imports |
| AI output violates schema | Preserve a redacted diagnostic, return a stable validation failure, and require retry or user review |
| Stale opportunity version at action time | Refresh or block; do not act from a stale snapshot when primary verification is required |
| Adapter leaks a vendor error | Translate it to a stable provider outcome and keep the raw detail in restricted operations telemetry |
| Background task tries direct table access | Reject in review and tests; require the owner command/query contract |
