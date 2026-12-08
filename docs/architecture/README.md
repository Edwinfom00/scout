# Architecture documentation

Status: **Established through M0.10** and the M0 audit, except items explicitly marked **Proposed** or **Open**. No M0.9 exists in the repository ([readiness review](../m0-readiness-review.md) C1). Unresolved items are tracked in the [decision register](../decision-register.md).

M0.2 defines Scout's implementation boundaries and contracts. M0.3 defines persistent intelligence inside those boundaries. M0.4 defines discovery infrastructure within the GDE/PAR boundary. M0.5 defines persistent agent runtime and mission execution. M0.6 defines trust and security documentation contracts. M0.7 defines economics, quotas, metering, cost controls, degradation, and entitlements. M0.8 defines provider-agnostic integrations, OAuth and webhook lifecycles, credential isolation, connection health, native-first routing, and verified provider constraints. M0.10 defines agent identity and persona, the onboarding journey, conversation, proactivity, presence, memory transparency, notifications, and intervention experience. These milestones authorize documentation and accepted decision records only; they do not authorize application scaffolding, dependencies, provider accounts, databases, extensions, migrations, deployments, or infrastructure.

## Map

| Document | Source of truth for |
|---|---|
| [System overview](system-overview.md) | System context, trust boundaries, Global Discovery Engine and Personal Agent Runtime |
| [Domain modules](domain-modules.md) | Module ownership, public contracts, dependency rules, and deterministic services |
| [Data and tenancy](data-and-tenancy.md) | Persistent agent identity, tenant isolation, database ownership, transactions, and deletion |
| [Messaging and execution](messaging-and-execution.md) | Events, durable jobs, checkpoints, realtime delivery, idempotency, policy and budget gates |
| [Agent runtime and mission execution](agent-runtime.md) | Agent/session/mission lifecycles, mission scheduling, memory-first planning, tool registry, resource controls, and recovery |
| [Discovery infrastructure](discovery/README.md) | Source registry, native retrieval, extraction, synchronization, geographic matching, compliance, cost, and recovery |
| [Persistent intelligence](intelligence/README.md) | Memory types, isolation, cache, invalidation, retrieval, learning, skills, context compilation, and recovery |
| [Trust and security](trust-security/README.md) | Centralized permissions, consent, threat controls, human approval, audit, retention, deletion, and incident recovery |
| [Economics and resource management](economics/README.md) | Free-first model, weekly quota, metering, token accounting, reservations, cost attribution, provider budgets, global caps, degradation, entitlements, future billing contracts |
| [Integrations](integrations/README.md) | Provider capability matrix, adapter contracts, capability discovery, OAuth lifecycle, credentials, webhooks, connection health, routing, resilience, private documents, idempotent external actions |
| [Agent identity and experience](agent-experience/README.md) | Persona independent of the model, onboarding stages and activation, conversation and continuity, proactive recommendations, presence, memory transparency, notifications, human intervention |
| [Assistant AI center](assistant-ai.md) | The single entry point for non-agent model calls, how to add an action, and the inventory of every AI call |
| [Providers and deployment](providers-and-deployment.md) | Provider ports, capability registration, runtime topology, secrets, and degradation |
| [Architecture acceptance criteria](acceptance-criteria.md) | Verifiable M0.2 through M0.10 implementation constraints |
| [Architectural conventions](conventions.md) | Reusable engineering and repository conventions |
| [Forms and buttons](forms-and-buttons.md) | Form file split, field markup, `h-10 rounded-md` sizing, button variants |
| [Decision records](decisions/README.md) | Accepted and proposed architectural choices and their rationale |

The [M0.1 product documentation](../product/README.md) remains authoritative for product behavior. Architecture refines how to implement confirmed requirements; it does not resolve product items marked **Open** or promote **Proposed** defaults.

## Reading paths

- A feature implementer reads the owning entry in [domain modules](domain-modules.md), then its data and message contracts.
- A persistence change starts with [data ownership](data-and-tenancy.md) and requires an owner-issued migration.
- A background or external action starts with [messaging and execution](messaging-and-execution.md), then the applicable provider port.
- An intelligence, retrieval, learning, context, or skill change starts with the [persistent intelligence map](intelligence/README.md).
- A quota, cost, metering, entitlement, or billing change starts with the [economics map](economics/README.md).
- A provider, connector, OAuth, webhook, or fallback change starts with the [integrations map](integrations/README.md) and its [capability matrix](integrations/provider-capability-matrix.md).
- A persona, onboarding, conversation, notification, or presence change starts with the [agent experience map](agent-experience/README.md).
- A deployment or vendor change starts with [providers and deployment](providers-and-deployment.md) and may require a new decision record.

## Product traceability

| M0.1 concern | Architecture source |
|---|---|
| Modes, consent, delegation, budgets, and audit (`FR-008`, `FR-015`–`FR-020`) | System overview and messaging/execution |
| Native-first discovery and shared index (`FR-009`, `FR-010`) | GDE boundary, domain modules, and provider ports |
| Discovery cost, source compliance, geography, matching, and private email separation | [Discovery infrastructure](discovery/README.md) |
| Private intelligence and learning (`FR-011`, `FR-012`) | PAR boundary, tenant-owned data, and persistent intelligence architecture |
| Versioned skills, missions, and durable work (`FR-013`, `FR-014`) | [Agent runtime and mission execution](agent-runtime.md), Skills/Execution modules, and persistent intelligence |
| Isolation, idempotency, secrets, recovery, and degradation (`QR-003`–`QR-007`, `QR-010`) | Data/tenancy, messaging/execution, providers/deployment, and [economics degradation](economics/cost-controls-and-degradation.md) |
| Weekly budget, internal cost controls, free-first model (`FR-017`, `FR-018`, BR-050–BR-065) | [Economics and resource management](economics/README.md) |
| Connected tools, consent, LinkedIn gating, uploads, safe degradation (`FR-003`, `FR-006`, `FR-015`, `FR-019`, `QR-005`, `QR-007`, `QR-010`, BR-015) | [Integrations](integrations/README.md) |
| Agent identity, onboarding experience, conversation, proactivity, presence, notifications (`FR-001`, `FR-022`–`FR-031`, `QR-011`–`QR-014`, BR-070–BR-080) | [Agent identity and experience](agent-experience/README.md) |

## M0.2 decision summary

1. Scout begins as a modular monolith with separately recognizable interactive and background entrypoints.
2. The shared Global Discovery Engine and private Personal Agent Runtime are bounded contexts with one-way data exposure.
3. One persistent personal-agent identity belongs to one tenant and is independent of sessions, providers, and executions.
4. A single PostgreSQL database is partitioned by logical ownership; private rows carry trusted tenant identity and are never queried from client-supplied ownership data.
5. State changes publish transactional outbox events. Trigger.dev performs durable work from explicit execution records and checkpoints.
6. Policy, consent, mode, budget, idempotency, and capability checks are deterministic and centralized before every external side effect.
7. Realtime channels project durable state; they are never the system of record.
8. Vendor SDKs remain behind capability-specific ports, and deployment preserves module boundaries without premature microservices.

## M0.3 decision summary

1. Neon PostgreSQL remains the only required intelligence store; Drizzle owns schema access and migrations, and pgvector provides rebuildable derived vector indexes.
2. Shared public intelligence, global procedural definitions, and tenant-private intelligence use structurally separate ownership, repositories, tables, caches, embeddings, dependency graphs, and retrieval paths.
3. Six explicit memory kinds replace opaque prompt history: semantic, episodic, procedural, decision, knowledge, and working memory.
4. A deterministic reuse-first strategy validates completed outcomes, cache entries, and canonical memory before incremental processing, retrieval, or new inference.
5. The Context Compiler produces a provenance-bearing, versioned manifest under a hard token budget.
6. Corrections, deletion, freshness, and version changes invalidate every affected derivative without rewriting completed history.
7. Feedback learning and skill acquisition create reversible proposals and immutable versions; they never grant authority.
8. Durable processing checkpoints and logical work keys make interruption and duplicate delivery idempotently recoverable.

## M0.4 discovery summary

1. GDE source registrations and capability-specific adapters gate every public retrieval; exact source catalogs and operation approvals remain open.
2. Retrieval escalates from reusable structured evidence through native HTTP, JSON-LD, static parsing, bounded crawling, browser rendering, and AI extraction; approved external search providers are last-resort fallbacks. The Cheerio, Crawlee, and Playwright bindings are **Proposed** in [ADR 0013](decisions/0013-discovery-retrieval-stage-bindings.md).
3. Source observations, extraction evidence, canonical records, public knowledge, cost receipts, and sync checkpoints retain versioned provenance.
4. PostgreSQL full-text retrieval is deterministic-first; pgvector is a private-scope-checked supplementary ranking signal, never an eligibility or truth authority.
5. MapLibre remains presentation-only; geography and work eligibility are server-validated, with unknown location or visa facts preserved as unknown.
6. Private email discoveries and their derivatives remain PAR-owned and cannot train or enrich shared GDE records.
7. Source compliance, rate limits, cost reservation, retries, freshness, and operator kill switches gate every expensive or external stage.
8. M0.4 authorizes this documentation design only; application code, dependency installation, database activation, source enablement, and infrastructure are excluded.

## M0.5 agent runtime summary

1. Persistent identity, authentication sessions, agent sessions, mission definitions, occurrences, and executions have distinct lifecycles and authority.
2. Permanent, one-time, and allowlisted event-driven missions create deduplicated occurrences; schedules and event delivery never replace Scout's durable state.
3. Planning is memory-first and deterministic-first: reuse valid outcomes and canonical memory, compile versioned context, execute bounded skill plans, and infer only when necessary.
4. A provider-agnostic Tool Registry narrows capability-specific adapters; centralized policy, consent, mode, budget, cost, idempotency, and freshness checks gate every side effect.
5. Trigger.dev is a durable adapter; Scout execution/checkpoint/action records and the transactional outbox remain canonical. SSE is a replayable projection only.
6. Five-hour weekly autonomous execution is a confirmed maximum. Weekly reset/accounting semantics and numeric resource thresholds remain unresolved and fail closed.
7. Daytona remains optional and disabled until a separate isolation/runtime decision is accepted.
8. M0.5 authorizes documentation only; no application code, dependency installation, database object, job, workspace, deployment, or infrastructure is initialized.

## M0.6 trust and security summary

Status: **Established for documentation contracts**. Implementation, provider configuration, legal text, and numeric retention or response targets are not authorized or selected.

1. Central policy evaluation is deny-by-default and is the only authority path; every read or side effect is checked at its boundary using trusted tenant context.
2. Policy, versioned consent, connector scopes, mode, capability verification, onboarding readiness, budgets, and operator controls are distinct inputs. No one approval implies another.
3. Every approval and consent is scoped, versioned, attributable, revocable, and checked again immediately before use. Revocation invalidates unused grants and stops new work.
4. Human approval binds to the exact action, recipient, final content, target, versions, and expiry; changes invalidate approval. Ambiguous authority or facts require a pause.
5. Uploaded files, provider results, webpages, email, and model outputs are untrusted data. Prompt injection cannot alter policy or authorize tools.
6. Tenant isolation, private object access, credential handling, recipient verification, factuality, idempotency, and audit evidence are explicit security invariants.
7. Retention periods, legal notice obligations, detailed response-time objectives, and provider-specific security configuration remain **Open** pending acceptance and professional review.
8. The AI Delegation Agreement is a product artifact draft only; it is not legal advice or approved terms and must receive professional review before being presented as binding.
9. M0.6 authorizes documentation only; no application code, dependency installation, provider account, database object, job, deployment, or infrastructure is initialized.

## M0.7 economics summary

Status: **Established for documentation contracts**. Reset timing, charging of waiting time, fault credits, degradation boundaries, commercial-use restrictions, downgrade handling, and every numeric value remain **Proposed** or **Open**.

1. User entitlements (autonomous seconds, features) and internal resource controls (tokens, money, provider calls, concurrency) are separate economies; neither relaxes the other.
2. The five-hour weekly ceiling is absolute: no carry-over, borrowing, transfer, pooling, or plan above it without amending BR-050.
3. Append-only, idempotent ledgers are the only source of balances: tenant ledgers in PAR Budget and Cost, and shared, provider, operator, and global ledgers in a Foundation Cost Guard module with no tenant identity. All dimensions are held before work starts, including worst-case in-flight duration and maximum model output.
4. Every unit has one cost scope before execution. Shared platform, discovery, and procedural costs are never charged to users.
5. Tenant envelopes, partitioned provider budgets, and a global spending cap drive deterministic degradation levels that reduce coverage and optional features, never safety, evidence quality, or data rights.
6. Exhaustion suspends at committed checkpoints; resumption requires full re-admission and recovery.
7. A new Entitlements module provides versioned plans and a closed feature registry as a deny-by-default policy input. A disabled billing port can only request entitlement changes.
8. M0.7 authorizes documentation only; no application code, dependency, payment provider, pricing, database object, job, deployment, or infrastructure is initialized.

## M0.8 integrations summary

Status: **Established for documentation contracts**. OAuth client ownership, provider plans and commercial terms, storage region, data-processing acceptance, tile and geocoder providers, and every numeric value remain **Proposed** or **Open**.

1. Scout-named capability ports front every provider; brokers and vendors are adapter targets, and broker catalogs never create capabilities.
2. Discovery only narrows. Enablement requires an accepted, expiring provider verification record, configuration, a provider budget, and operator activation.
3. A new Foundation Provider Registry owns provider-wide health, circuits, rate buckets, verification, and data eligibility without tenant identity; PAR Connections owns OAuth lifecycle, subscriptions, cursors, connection health, and the connector inbox.
4. Credentials stay with their holder; Scout stores opaque references and verifies broker account ownership before every call.
5. Webhooks are verified, committed, deduplicated, and processed as cursor hints under current consent.
6. Routing is deterministic and native-first; free tiers are partitioned budgets; identity-bound actions have no fallback; ambiguous sends become `unknown`.
7. Verified constraints: LinkedIn self-serve APIs do not support Scout's use cases; Gmail read scopes need an annual assessment; UploadThing private files need a paid plan; DeepSeek private-data use needs a data-processing review. Affected capabilities stay disabled.
8. M0.8 authorizes documentation only; no application code, dependency, provider account, OAuth client, webhook, database object, job, deployment, or infrastructure is initialized.

## M0.10 agent identity and experience summary

Status: **Established for documentation contracts**. Supported languages, catalogs, intent registry, out-of-app channels, notification frequency, intervention expiry, retention, and AI-assistance disclosure remain **Proposed** or **Open**.

1. Agent identity, persona, and model binding are separate layers. Persona is versioned presentation in a new PAR Agent Persona module and cannot change identity, memory, authority, or model.
2. Persona choices come from closed catalogs; free-text personality instructions are rejected; persona text is data.
3. No deterministic decision service has a persona input; required disclosures are structured and personality-proof; metamorphic tests across personas gate release.
4. Onboarding has eleven owner-committed stages, adding AI processing consent (a new Consent record kind) and persona confirmation as gates; generated CVs are valid only when fully fact-backed and approved; the MapLibre globe is presentation with a non-map equivalent.
5. Activation plays only after the readiness transition commits and starts no external action.
6. A new PAR Conversation module owns agent sessions, turns, anchors, conversation-originated proposals, a closed intent registry, and the presence projection. Free text never approves; conversation never elevates.
7. Continuity comes from canonical memory and committed projections. Proactivity runs through missions as deduplicated in-app recommendations.
8. A new PAR Notifications module delivers classed notifications in-app over SSE; out-of-app channels are **Open**.
9. Presence is a deterministic, truthful projection of committed state.
10. M0.10 authorizes documentation only; no application code, dependency, provider, notification channel, tile source, database object, job, deployment, or infrastructure is initialized.

## Status discipline

- **Established** architecture and **Accepted** ADRs are binding for implementation.
- **Proposed** items require acceptance before an implementing agent relies on them.
- **Open** items must remain configurable or disabled; implementation must not choose them silently.
