# Agent runtime and mission execution

Status: **Established for M0.5**, except items explicitly marked **Proposed** or **Open**.

M0.5 defines the persistent agent's execution contract and its relationship to missions, sessions, skills, provider tools, policy, budgets, and durable work. It authorizes documentation and [ADR 0008](decisions/0008-persistent-agent-runtime-and-missions.md) only. It does not authorize application code, dependency installation, schemas, migrations, provider accounts, scheduled jobs, workspaces, deployments, or infrastructure.

## Boundaries and ownership

The Personal Agent Runtime (PAR) is a logical runtime inside Scout's modular monolith, not a long-lived model process or a separate service. Its identity is the persistent `agent_id` owned by Identity; it survives login sessions, conversational sessions, model changes, skill versions, and mission executions.

The Execution module owns mission definitions and versions, triggers, execution plans, step state, durable checkpoints, cancellation, retries, idempotency claims, and terminal outcomes. Delegation, Consent, Budget and Cost, Skills, Intelligence, Connections, and Audit retain ownership of their respective decisions and records. An application use case composes their public contracts; the Execution module does not write their tables or make their decisions.

The Scheduler is an Execution capability backed by Trigger.dev, not an independent authority or service. It persists schedule intent and due work in Scout state, then uses a Trigger.dev adapter for durable wake-up and execution. Trigger.dev run IDs are correlations, not mission or execution identity. A transactional outbox remains the durable dispatch source.

The provider-agnostic Tool Registry is a control-plane capability registry. It resolves a Scout tool capability to an enabled, verified adapter and normalized contract. It owns neither provider credentials nor user consent; Connections owns provider connection metadata and Delegation/Consent owns authority. AI receives only the exact authorized tool subset for a step.

```mermaid
flowchart LR
    U[User commands and events] --> APP[Application use cases]
    APP --> M[Mission and Execution]
    M --> S[Scheduler]
    S --> T[Trigger.dev adapter]
    T --> W[Task entrypoint]
    W --> M
    M --> P[Policy, consent, budget, cost]
    M --> I[Intelligence and Context Compiler]
    M --> SK[Versioned Skills]
    M --> R[Tool Registry]
    R --> A[Capability-specific adapters]
    A --> V[Providers and connected tools]
    M --> DB[(Neon PostgreSQL)]
    M --> SSE[SSE projection]
    SSE --> U
```

Arrows are calls through module contracts and declared ports. They do not authorize direct table access or bypass current policy evaluation.

## Persistent identity, agent session, mission, and execution

These are separate concepts:

| Record | Lifetime and purpose | Authority implication |
|---|---|---|
| `agent_id` | Stable identity of one tenant's PAR | None by itself |
| Authentication session | Credential-backed login context | Establishes an actor; tenant and agent are resolved server-side |
| Agent session | Optional conversational/control context for a user interaction | Carries no authority beyond current actor and explicit commands |
| Mission definition | Versioned intent, trigger, constraints, and skill references | Describes desired work; not permission to execute |
| Mission occurrence | One deduplicated firing of a mission trigger | Inert until readiness, policy, budget, and capability gates pass |
| Execution | Durable attempt graph for one occurrence or explicit run | Pins immutable input and versions; each side effect requires fresh authorization |

### Agent lifecycle

```mermaid
stateDiagram-v2
    [*] --> provisioned
    provisioned --> ready: every onboarding gate proven by ReadinessService
    ready --> paused: user or operator pauses
    paused --> ready: explicit resume and readiness recheck
    ready --> suspended: access, policy, or integrity hold
    paused --> suspended: access, policy, or integrity hold
    suspended --> ready: hold cleared and user-facing recheck passes
    provisioned --> deleting: deletion requested
    ready --> deleting: deletion first revokes authority
    paused --> deleting: deletion first revokes authority
    suspended --> deleting: deletion first revokes authority
    deleting --> deleted: owned-data workflow completes
```

Agent state is a deterministic readiness input, not a provider or model state. `deleted` is terminal. Account/session closure alone never changes agent identity or mission authority. A deletion workflow first revokes authority and safely stops affected work, following [data ownership and deletion rules](data-and-tenancy.md).

### Agent-session lifecycle

```mermaid
stateDiagram-v2
    [*] --> open: authenticated interaction starts
    open --> open: command or user message
    open --> idle: inactivity
    idle --> open: authenticated return
    open --> closed: explicit close or logout
    idle --> expired: retention/session policy expires
    closed --> [*]
    expired --> [*]
```

Agent sessions are optional, tenant-scoped interaction records owned by the Conversation module (assigned in M0.10). They may refer to a context manifest and accepted commands, but cannot be used as memory, authorization, a scheduler lease, or execution truth. Closing a session does not cancel a durable mission; explicit pause/cancel commands do. The persona users see is a separate versioned presentation layer ([agent identity and persona](agent-experience/identity-and-persona.md)); it is not part of agent identity or any decision.

## Mission contract

An immutable mission version describes a bounded intent and how it can be triggered. It is not an executable prompt with unrestricted tools.

```text
Mission {
  missionId
  tenantId
  agentId
  activeVersion
  lifecycleState: draft | active | paused | completed | retired
  createdAt
  updatedAt
}

MissionVersion {
  missionId
  version
  missionKind: permanent | one_time | event_driven
  goal
  triggerDefinition
  inputSchemaVersion
  skillReferences[]: { skillId, pinnedVersion }
  eligibleModes[]
  policyReference
  requiredConsentClasses[]
  allowedCapabilityKeys[]
  timeAndCostClass
  concurrencyClass
  deduplicationPolicyVersion
  createdAt
}
```

Mission lifecycle state belongs to the mission aggregate, not its immutable definition version. Changes to goal, trigger, schema, skills, modes, capabilities, cost class, or deduplication semantics create a new version. Existing occurrences pin the original version. A material authority increase requires affirmative user approval and current policy review; a new version does not inherit broader authority implicitly.

| Mission kind | Trigger contract | Repetition and deduplication |
|---|---|---|
| `permanent` | A recurring schedule or bounded recurring condition, with timezone/config version and next-due watermark | Each due occurrence has a deterministic occurrence key. At most one active occurrence per mission; missed ticks are coalesced, not replayed as an unbounded backlog. |
| `one_time` | Explicit user request or one accepted future `runAt` | One logical occurrence. Retrying resumes the same occurrence and execution lineage; a deliberate rerun is a new occurrence. |
| `event_driven` | Allowlisted, versioned domain event type plus validated filter and optional debounce/coalescing rule | Event ID and mission version form the deduplication input. Event consumer uses inbox receipts and never trusts event payload for tenant or authority. |

Permanent scheduling is disabled when schedule semantics, timezone, or required budget configuration are missing or invalid. Event-driven subscriptions are limited to registered event contracts; arbitrary model-authored event handlers are forbidden. A trigger only requests evaluation: current state, readiness, freshness, policy, consent, budget, operator controls, and idempotency determine whether work may continue.

## Mission and execution state machines

Mission lifecycle describes intent; execution lifecycle describes one durable occurrence. Pausing a mission prevents new occurrences. It requests cancellation or safe pause of existing runs according to the user's command; it does not erase completed effects.

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> active: validated activation and required approval
    active --> paused: user, policy, or operator pause
    paused --> active: explicit resume and validation
    active --> completed: one-time mission accepted outcome
    active --> retired: permanent or event mission retired
    paused --> retired
    completed --> retired
```

```mermaid
stateDiagram-v2
    [*] --> planned
    planned --> authorized: current gates allow
    planned --> waiting_user: confirmation or required input
    planned --> blocked: readiness, policy, budget, or capability denies
    authorized --> queued
    queued --> running
    running --> checkpointed: bounded unit committed
    checkpointed --> authorized: re-evaluate before next unit/effect
    running --> waiting_provider: accepted wait state
    running --> waiting_user: intervention required
    running --> retry_scheduled: retryable, within limits
    running --> paused: explicit pause at a safe checkpoint
    running --> cancelling: cancellation or revocation observed
    running --> completed: all required outcomes accepted
    running --> partially_completed: non-required work failed after accepted outcomes
    running --> failed: terminal failure
    running --> blocked: authority or resource limit prevents continuation
    waiting_provider --> authorized: provider event or timeout
    waiting_user --> authorized: valid intervention; full reauthorization
    retry_scheduled --> authorized: retry due; full reauthorization
    blocked --> authorized: blocking condition cleared; new decision
    paused --> authorized: explicit resume; full reauthorization
    cancelling --> cancelled: safe stop and in-flight effects reconciled
    cancelling --> partially_completed: safe stop after accepted effects
    authorized --> cancelled
    queued --> cancelled
    waiting_user --> cancelled
    waiting_provider --> cancelled
    retry_scheduled --> cancelled
    paused --> cancelled
```

`checkpointed` is a durable non-terminal state. State transitions use compare-and-set on aggregate version and a transition table that validates actor, cause, and allowed predecessor. Terminal states do not transition back to active. A new attempt after a terminal outcome is a new execution linked to the prior one and requires a new occurrence or explicit rerun.

## Memory-first planning and context compilation

Planning minimizes inference and has an ordered, inspectable path:

1. Authenticate the initiating actor or load the trusted tenant and agent from the stored mission/execution. Reject payload-supplied ownership.
2. Resolve a stable mission occurrence key; return the existing accepted result for a duplicate occurrence.
3. Check agent and mission lifecycle, current readiness, event freshness, revocation, kill switches, policy, mode, consent, budget, and resource limits. Denial or user intervention is a deterministic result, not a model prompt.
4. Reuse an exact completed result or valid cache artifact only after validating scope, dependency watermarks, freshness, and pinned versions.
5. Load canonical memory and the pinned active Skill contract. Use deterministic matching, rules, and step templates to construct the plan when they suffice.
6. Compile the minimum necessary context from authorized memory and evidence. Record an immutable `ContextManifest` reference, content hash, memory/provenance references, compiler/tokenizer/prompt versions, truncation decisions, and reserved token budget.
7. Invoke DeepSeek through the Vercel AI SDK only for an unresolved extraction, ranking, classification, bounded planning proposal, or draft that requires inference. Validate structured output against the pinned skill schema and deterministic domain rules.
8. Re-evaluate authority and resource envelope before persisting a plan, scheduling its next unit, or invoking any tool. A model result is never itself a permission or a committed domain fact.

Context compilation follows the accepted [M0.3 compiler contract](intelligence/context-compiler-and-retrieval.md): trusted scope filtering precedes retrieval; reusable and canonical evidence precedes inference; provenance, freshness, and a hard token budget are mandatory. The mission stores references to manifests rather than duplicating unbounded prompt history. Context snapshots do not override newer corrections, deletion tombstones, revocation, or side-effect-time verification.

```text
PlanRequest {
  tenantContext: server-resolved
  missionId
  missionVersion
  occurrenceKey
  goal
  validatedInputReferences[]
  availableSkillVersions[]
  currentMode
  policyAndConsentVersions
  resourceEnvelope
}

PlanResult =
  deterministicPlan { steps[], dependencyGraph, checkpointBoundaries }
  | inferenceProposal { proposal, contextManifestId, validationRequired: true }
  | requiresUser { reasonCode, safeOptions[] }
  | blocked { reasonCode, retryAfter? }
```

Plans are finite directed acyclic step graphs with explicit input/output schemas, allowed capabilities, bounded units, cost class, retry class, idempotency behavior, and safe checkpoint boundaries. Dynamic model output may fill typed parameters or propose bounded branches inside this graph; it cannot add a capability, remove a required gate, make a step unbounded, or change the execution mode.

## Reusable skills and incremental execution

Every step references an immutable, evaluation-backed skill version with declared input/output schemas, capabilities, modes, consent, side effects, cost, idempotency, checkpoint schema, and escalation conditions. Executions pin skill versions for the full recovery lifetime; incompatible versions pause rather than reinterpret state. Skill acquisition, activation, isolation, and learning follow [learning and skills](intelligence/learning-skills-and-consolidation.md).

Work is divided into small logical units. Each unit has a stable key derived from tenant scope when private, mission occurrence, execution, step, skill version, input/dependency versions, and unit identity. The owner commits accepted output, checkpoint sequence, budget consumption, and outbox events atomically where they share an owner transaction. Cross-module progress uses durable references and versioned events, not a fictional distributed transaction.

```text
MissionCheckpoint {
  executionId
  stepId
  sequence
  checkpointSchemaVersion
  missionVersion
  skillVersion
  inputSnapshotHash
  contextManifestId?
  dependencyWatermark
  completedWorkUnitKeys[]
  acceptedOutputReferences[]
  pendingWorkDescriptor
  resourceConsumption
  emittedEventIds[]
  committedAt
}
```

The execution record, not Trigger.dev history, owns truth. Worker payloads contain opaque IDs and correlation metadata only. Each task reloads the execution, context, version pins, and current authority from Scout storage before work.

## Scheduling, prioritization, and concurrency

The Scheduler converts committed mission intent into deduplicated due occurrences and outbox dispatches. It stores a versioned schedule definition, next due time/watermark, timezone reference, last accepted occurrence, and missed-tick policy. Trigger.dev schedules/wake-ups may be rebuilt from this state. Duplicate, delayed, or lost wake-ups do not create or lose business occurrences.

**Proposed priority policy** (requires product acceptance before implementation):

1. Safety/control-plane commands (revocation, cancellation, kill switch, and budget stop) preempt all work.
2. User-requested intervention responses and approved resumption are next.
3. Explicit user-started one-time work precedes scheduled work.
4. Due one-time scheduled work precedes event-driven work; event-driven work precedes permanent recurring work.
5. Within a class, order by due/received time, then stable mission and occurrence identifiers. Use tenant-fair queue selection so a single tenant cannot occupy all global slots.

This order is deterministic and auditable, but the precedence between scheduled and event-driven work and any user-configurable priority are **Open product decisions**. No numeric priority weights or deadline promises are inferred. Until the proposed order is accepted, the scheduler may only honor an explicitly accepted policy; it must not invent a default priority.

Concurrency is bounded independently by global runtime, tenant, mission, capability/provider, and resource class. A claim uses a lease plus a monotonically increasing fencing token; stale workers cannot commit after losing the lease. Budget reservations, mission occurrence claims, action claims, and concurrency slots are atomic and have bounded expiry/recovery paths. Exact limits are **Open configuration**; absent limits fail closed for the affected work. Fairness never weakens per-tenant isolation or the five-hour autonomous ceiling.

## Authority, modes, and human intervention

All modes use the same deterministic control plane and capability registry. Discovery can retrieve, match, summarize, and plan but cannot obtain an external-action grant. Copilot may draft and stage an action; the exact canonical target and final content hash must be explicitly approved before invocation. Autopilot may invoke only an approved action class within current policy, explicit action-class and connector consent, verified capability, freshness, budget, and cost envelope.

Readiness and authority are checked when the mission is created, when an occurrence is admitted, when execution resumes, and immediately before every external side effect. A valid grant is short-lived, single-use, and bound to tenant, agent, execution, step, exact capability, target, content hash, policy, consent, skill, budget reservation, and expiry. A model, skill, schedule, tool registry entry, or previous grant cannot create or broaden authority.

`waiting_user` includes exact-action approval, missing required information, policy conflict, unsupported/uncertain evidence, consent, and limit resolution. The intervention request records its reason, relevant rule/version, proposed safe choices, expiry, and invalidation dependencies. A user response is a typed command from an authenticated session. It cannot retroactively validate stale content: if target, content, policy, consent, skill, capability, or evidence changes, the response is invalidated and the user must review the new proposal.

## Budget and resource envelope

Each autonomous execution is subject to the confirmed maximum of five hours per user per week. Budget is reserved before a bounded unit and settled against measured active execution; concurrent reservations cannot overrun the cap. On exhaustion, queued work is paused, running work stops at the next safe checkpoint, unavoidable in-flight effects are reconciled, and unused reservation is released. User Discovery time and Copilot editing time are excluded; autonomous background work is counted. Proposed reset timing and active-vs-waiting accounting details remain unresolved in [BR-056/057](../product/business-rules.md) and must not be assumed.

Internal resource controls are distinct from the user entitlement and are never relaxed because budget remains. Each work unit has a versioned envelope covering:

- model input/output token reservation and cumulative token ceilings;
- internal monetary/cost-class allowance and provider rate limits;
- bounded attempts, backoff, elapsed runtime, fan-out, and per-tenant/global concurrency;
- tool/source quotas, timeout, response size, and circuit-breaker state;
- storage/artifact limits and optional workspace lifetime where applicable.

Every applicable bound must be configured and checked before the corresponding work. Missing numeric thresholds, weekly reset semantics, or cost policy fail closed. No thresholds are defined by this document. The control plane records reservations, actual receipts, reconciliation, and reason codes. M0.7 details quota periods, metering, token accounting, ledgers, suspension, and degradation in [economics and resource management](economics/README.md).

## Provider-agnostic Tool Registry

A tool is a Scout capability contract, not an LLM function name or a vendor method.

```text
ToolCapability {
  capabilityKey
  contractVersion
  inputSchemaVersion
  outputSchemaVersion
  sensitivity
  allowedModes[]
  requiredConsentClasses[]
  sideEffectClass
  idempotencyContract
  reconciliationContract
  costClass
  resourceEnvelopeVersion
  timeoutAndRetryClass
  adapterBindings[]: { providerKey, adapterVersion, verification, enabled, health }
}
```

For each step, the registry resolves only bindings whose contract version is compatible, verification is accepted, provider is enabled and healthy, connection scopes suffice, and policy/consent/mode allow the exact operation. It returns a narrowed tool schema and opaque binding reference. Provider selection and fallback are deterministic configuration; a model cannot choose an unregistered provider or fallback.

Adapters validate inputs, obtain a current grant for side effects, send minimum necessary data, normalize outcomes, and preserve receipt identifiers for reconciliation. The model sees only sanitized tool names and schemas needed for its bounded task. Tool results are untrusted evidence until domain validation; adapter success is not a committed Scout outcome.

Composio is the validated connected-tool direction; each operation still requires its own scopes, consent, capability registration, and idempotency/reconciliation contract. Model inference uses DeepSeek through the Vercel AI SDK. Durable dispatch uses Trigger.dev. Domain and skill contracts do not import these SDK types.

## Optional on-demand Daytona workspaces

Daytona is not part of the required runtime topology and must not be created, provisioned, or assumed available by default. **Proposed optional adapter contract:** a mission may request an isolated ephemeral workspace only when an operator has enabled the Daytona capability and accepted its security, resource, and lifecycle configuration. Workspace creation is a separately authorized capability and must pass policy, consent where applicable, budget, and resource gates.

The workspace receives only the minimum task-scoped files/secrets, has a fixed lifetime and resource envelope, exposes no unrestricted network or host credentials by default, and is destroyed or quarantined at terminal completion. Its outputs are untrusted artifacts and require validation before persistence or action. Daytona changes execution isolation only; it cannot change the agent identity, mission authority, tool registry, or required Trigger.dev durability. Missing Daytona configuration disables the option without affecting baseline operation. Exact isolation/network policy and activation remain **Open** and need a later accepted decision.

## Cancellation, retries, and external idempotency

Cancellation is a durable command. It blocks new step dispatch and grants immediately, marks the execution `cancelling`, signals Trigger.dev best-effort, and stops at the next safe boundary. If a provider call is already in flight, the worker records that fact and reconciles it before terminalizing. `cancelled` means no further work will occur, not that no external effect occurred; accepted effects remain in the audit history. If prior effects succeeded, the user-visible result is `partially_completed` or a cancelled state with explicit completed-effect details, never a false all-or-nothing claim.

Retries classify failures as:

- transient infrastructure/rate limit: bounded retry with provider `Retry-After`, backoff, jitter, and circuit checks;
- invalid input, stale evidence, schema drift, policy/consent denial, or missing capability: no automatic retry; block or require user/owner correction;
- resource exhaustion: pause until an explicitly valid budget/configuration event;
- ambiguous external result: reconcile from provider receipt/action history; never blindly resubmit;
- deterministic business rejection: terminal or user intervention, according to the skill contract.

Attempt limits and timing are versioned resource configuration, not constants invented here. Every retry rechecks authority, budget, idempotency, versions, and cancellation. An expired pre-submission claim may be recovered only after proving no submit occurred; an unknown submitted claim is reconciled or remains paused.

An external idempotency key derives from tenant, mission occurrence, capability, canonical target, content hash, and logical action ordinal. Provider-native idempotency keys are used when supported. A successful prior action returns its stored result without a second provider call; changed content or target requires new approval and a new key.

## Streaming activity and durable projection

SSE projects committed activity to the authorized tenant session with monotonically increasing versions and resumable cursor. Events include mission/execution state, step progress, checkpoint accepted, intervention required, budget/resource stop, provider wait, retry scheduling, and terminal outcomes. Payloads are audience-filtered and contain no credentials, unnecessary private content, raw model chain-of-thought, or authority grants.

The stream is not a command channel or system of record. Commands use authenticated HTTPS. On reconnect, the server replays by cursor or reloads the current durable projection; polling remains the fallback. Stream failure never interrupts work, and stream delivery never grants permission.

## Recovery protocol

On every initial run, resume, or retry:

1. Load trusted tenant, agent, mission version, occurrence, execution and lease from Scout storage; reject stale fencing tokens.
2. Verify active state, compatible schemas, pinned skills/context, input hash, dependency watermark, and cancellation/deletion status.
3. Checkpoint-replay only committed work-unit outcomes; repair or quarantine missing/corrupt references without skipping required steps.
4. Reconcile any submitted/ambiguous external action before planning a retry.
5. Reevaluate readiness, mode, policy, consent, connector health/scopes, capability, freshness, resource envelope, budget, and operator controls.
6. Claim remaining resource and budget reservations atomically before continuing.
7. Execute one bounded unit and commit its validated output, consumption, checkpoint, and outbox event. Repeat from step 1 after every boundary or uncertain transition.
8. Release/settle reservations and emit a terminal outcome only after every required step has an accepted durable result or a documented partial/failure result.

Trigger.dev outage leaves outbox intent pending. Database outage prevents new mutations and side effects. Worker interruption before commit repeats the same logical work key; after commit it returns the committed result. Compatible readers for pinned checkpoint and skill versions remain available while recoverable executions reference them.

## Failure matrix

| Failure | Required behavior |
|---|---|
| Duplicate schedule tick or event delivery | Existing occurrence/inbox result wins; no duplicate execution |
| Trigger wake-up delayed or lost | Outbox retry/reconciliation re-dispatches from Scout state |
| Two workers claim one occurrence | One fenced lease wins; loser cannot commit |
| Worker dies before checkpoint commit | Retry same work key; no accepted output is lost |
| Worker dies after commit before ack | Return committed outcome and advance from the next checkpoint |
| Tool succeeds but database commit fails | Preserve receipt/key, reconcile; never report success or blindly repeat |
| Policy, consent, mode, or capability narrows | Invalidate unused grants, block dispatch, pause at safe boundary |
| Weekly budget or internal limit is reached | Stop before next unit/side effect, settle, checkpoint, and pause |
| Context dependency is corrected/deleted | Tombstone blocks future reads; recompile or pause and preserve historical decision basis |
| Pinned skill/checkpoint reader is incompatible | Keep execution paused; use compatible reader or explicit tested migration |
| Daytona creation/cleanup fails | Do not widen execution elsewhere; quarantine safely, alert, and retain only allowed metadata |
| SSE disconnects | Execution continues; resume by cursor or durable projection |

## Invariants

1. Persistent `agent_id` is independent of every session, mission, provider, skill, and execution.
2. Trigger.dev, model threads, and realtime streams are never canonical mission or execution state.
3. Only a committed, validated Scout record advances mission, execution, checkpoint, budget, or action history.
4. No model or skill can grant authority, change a mode, add tools, raise limits, or bypass a state transition.
5. All external side effects pass the same deterministic authority gate immediately before invocation.
6. Every mission occurrence, work unit, event delivery, and external action has a stable idempotency contract.
7. At most one valid fenced worker owns a logical active step; atomic reservations prevent budget or concurrency overrun.
8. Every retry revalidates current authority, resources, versions, and cancellation; ambiguous effects are reconciled.
9. Five-hour weekly autonomous execution is a hard product ceiling; unresolved reset/accounting policy is never guessed.
10. Discovery cannot cause an external side effect; Copilot requires exact final action approval; Autopilot requires pre-approved action-class consent.
11. Realtime, Daytona, and provider availability cannot weaken tenancy, consent, audit, or durable recovery.
12. Missing required configuration fails closed with a stable reason and visible blocked/intervention state.

## M0.5 open decisions

- Accept or revise the proposed priority order, including scheduled-vs-event-driven precedence and whether users can set priority.
- Accept weekly reset and active/waiting time-accounting semantics (BR-056/057).
- Define numeric token, cost, runtime, concurrency, retry, quota, and artifact limits by workload class.
- Define initial eligible event types, mission creation/edit UX, and supported recurrence/timezone semantics.
- Decide which interventions expire and whether mission-level pause behavior differs by kind. M0.10 defines in-app intervention notifications and forbids auto-approval on expiry; out-of-app channels and reminder cadence remain open ([notifications](agent-experience/conversation-and-proactivity.md#6-notifications)).
- Accept Daytona isolation, network, secret, resource, retention, and cleanup policy before enabling it.
- Define retention periods for session transcripts, execution diagnostics, and activity projections.

No implementation may resolve these items silently. Until accepted, a capability that depends on an unresolved item is disabled or requires user/operator intervention.
