# 0008: Persistent agent runtime and mission execution

Status: **Accepted**
Date: 2026-12-07

## Context

Scout's product requires one persistent personal agent to plan and resume bounded work across user sessions. The existing identity, durable execution, centralized authority, provider-port, and intelligence decisions establish the foundations, but do not fully define mission kinds, session boundaries, scheduling, memory-first planning, tool selection, intervention, or lifecycle recovery.

M0.5 is a documentation milestone. This record authorizes no application code, dependency installation, schema, migration, provider setup, jobs, workspace provisioning, or infrastructure.

## Decision

- Keep `agent_id`, authentication session, optional agent session, mission definition, mission occurrence, and durable execution as distinct records and lifecycles. The Execution module owns mission/execution orchestration; feature owners retain their own data and decisions.
- Represent recurring (`permanent`), explicit/scheduled one-shot (`one_time`), and allowlisted domain-event (`event_driven`) missions as immutable versioned intent. Occurrences are deduplicated, bounded, and inert until current control-plane checks pass.
- Make memory-first planning deterministic: validate scope and limits, reuse valid completed work and canonical memory, compile provenance-bearing context, prefer deterministic skill plans, then invoke DeepSeek through the Vercel AI SDK only for bounded unresolved work.
- Keep Skills immutable, evaluated, version-pinned, schema-bounded, and unable to grant authority. Incremental work uses stable keys, durable versioned checkpoints, and compatible recovery readers.
- Use a provider-agnostic Tool Registry of capability contracts and verified adapter bindings. It provides only a narrow per-step tool set; all side effects require current centralized policy, consent, mode, budget, capability, freshness, and idempotency checks.
- Use Trigger.dev as a durable wake-up/worker adapter, with Scout's database, transactional outbox, execution records, checkpoints, and action history as business truth. At-least-once delivery, leases/fencing, atomic reservations, reconciliation, and bounded retries provide recoverability.
- Stream committed tenant-scoped projections over SSE; interventions and commands use authenticated HTTPS. Cancellation stops new work and reconciles unavoidable in-flight effects.
- Enforce the confirmed five-hour weekly autonomous ceiling and fail closed for missing internal resource configuration. Do not infer reset/accounting semantics or numeric limits.
- Keep Daytona optional and disabled absent a later accepted isolation/runtime decision. A workspace cannot expand authority or replace durable execution.

Mission-priority ordering, numeric limits, weekly reset/accounting details, activation of Daytona, and other listed open product/operational choices remain explicitly unresolved in the [Agent Runtime specification](../agent-runtime.md).

## Consequences

- Mission intent, schedules, model activity, and Trigger.dev history cannot independently authorize work.
- Duplicate schedules/events and concurrent workers must resolve through durable occurrence keys and fenced claims.
- Every resume and retry reloads trusted ownership, compatible versions, current policy, budget, and capability health.
- AI inference is subordinate to typed skill plans, context provenance, token reservations, and deterministic validation.
- Cross-module work composes public contracts; it does not introduce a new service or shared mutable table.
- Runtime initialization remains a separate milestone requiring explicit authorization.

## Alternatives considered

- Make a conversation thread the persistent agent: rejected because sessions and provider threads are transient and cannot own durable authority or recovery.
- Let Trigger.dev schedules or run history own missions: rejected because provider state is not Scout's canonical business state.
- Let an LLM select arbitrary tools and schedules: rejected because model output cannot grant authority or define unbounded work.
- Use a generic provider tool interface with hidden semantics: rejected in favor of capability-specific contracts and normalized outcomes.
- Require Daytona for all execution: rejected because the validated topology is operational without it and isolation policy is not yet accepted.

## Verification

The [Agent Runtime specification](../agent-runtime.md) defines contracts, state machines, context compilation, scheduling, tool registry, failure recovery, invariants, and open decisions. [Architecture acceptance criteria](../acceptance-criteria.md#m05-agent-runtime) define implementation evidence. Documentation-only scope is verified by the M0.5 gate; no runtime or dependency is initialized.
