# Provider abstractions and deployment topology

Status: **Established for M0.2**, extended by M0.8 and M0.10. Specific provider catalogs and infrastructure sizing remain **Open** where M0.1 does not decide them.

The M0.5 provider-agnostic Tool Registry and its per-step filtering contract are specified in [Agent Runtime](agent-runtime.md#provider-agnostic-tool-registry). The registry does not replace capability-specific provider ports or centralized authorization.

M0.8 refines these ports with capability discovery, verification records, OAuth and webhook lifecycles, credential isolation, connection health, native-first routing, and verified provider constraints in [Integrations](integrations/README.md).

## Provider boundary principles

Validated vendors implement Scout-owned, capability-specific ports. Vendor SDK objects do not cross into domain contracts, and a single generic `Provider` interface does not erase material differences in consent, evidence, idempotency, or failure semantics.

| Port family | Validated adapter direction | Domain-facing responsibility |
|---|---|---|
| Identity | Better Auth | Authenticate actor and resolve account/session facts; Scout resolves tenant membership |
| Persistence | Neon through Drizzle, with pgvector for derived embeddings | Transactions, owner repositories, migrations, outbox/inbox primitives, and rebuildable vector retrieval indexes |
| Model inference | DeepSeek through Vercel AI SDK | Bounded structured inference and streaming text under token/cost policy |
| Durable execution | Trigger.dev | Enqueue, schedule, retry, cancel signal, and run correlation |
| Connected tools | Composio (direct first-party adapters **Proposed** as alternative bindings, ADR 0011) | Inspect scoped capabilities, connection health, revoke, and invoke an authorized operation |
| File transport | UploadThing | Upload authorization, storage reference, retrieval, and deletion |
| Geographic presentation | MapLibre (GL JS 5.0 or later for globe projection, M0.10) | Render and edit geometry; server modules validate and own geographic policy |
| Map tiles and place data | **Open** (no provider accepted; public OSM servers excluded) | Basemap tiles for the map and globe; place-level geocoding; country and region reference data |
| Notification channel | In-app only (Scout SSE and inbox); out-of-app providers **Open** | Deliver notification projections; never carry authority or sensitive content |
| Job source | Capability-specific native adapters | Retrieve source records with provenance, freshness, rate-limit, and verification semantics |
| Search fallback | Approved fallback adapters only | Search after documented coverage insufficiency and label fallback provenance |
| Clock/configuration | Platform adapters | Supply controlled time and accepted policy configuration to deterministic services |

Daytona has no required port or deployment role. It may be evaluated later for isolated execution through a separate accepted ADR.

## Port contract requirements

Every provider capability declares:

```text
ProviderCapability {
  providerKey
  capabilityKey
  adapterVersion
  verificationStatus
  allowedModes
  requiredScopes[]
  inputSchema
  normalizedOutcomeSchema
  sideEffectClass
  idempotencySupport
  reconciliationSupport
  timeoutAndRetryPolicy
  dataSensitivity
  healthState
  enabledByConfiguration
}
```

An enabled adapter is not automatically an authorized capability. The capability registry must also show verified status, configuration, healthy connection, current user consent, allowed mode, policy permission, and budget approval.

LinkedIn starts with no enabled capabilities. Each operation requires a capability-specific verification record covering technical behavior, contractual permission, scopes, rate limits, consent UX, side effects, reconciliation, and failure handling.

## Adapter rules

1. Validate domain input before mapping it to a vendor request.
2. Send the minimum data necessary for the declared capability.
3. Apply explicit timeouts, bounded retries, rate-limit handling, and circuit breakers.
4. Normalize vendor results into stable Scout outcomes: success, rejected, retryable, unavailable, ambiguous, or requires-user.
5. Preserve provider request/receipt identifiers needed for reconciliation without leaking secrets.
6. Never treat an SDK exception, HTTP acceptance, or model response as a committed domain result.
7. Fallbacks must be capability-compatible and approved; a fallback cannot widen scopes, weaken provenance, or change side-effect semantics.
8. Test adapters with contract fixtures for success, schema drift, timeout, rate limit, partial response, duplicate request, revocation, and ambiguous completion.

## Deployment topology

```mermaid
flowchart TB
    subgraph Client[Untrusted client]
      B[Browser with MapLibre]
    end

    subgraph App[Scout application deployment]
      N[Next.js delivery adapters]
      MOD[Domain and application modules]
      SSE[SSE projection endpoint]
      OD[Outbox dispatcher]
    end

    subgraph Jobs[Durable background boundary]
      TR[Trigger.dev]
      WK[Scout task entrypoints]
    end

    subgraph Data[Managed data boundary]
      PG[(Neon PostgreSQL)]
      UF[UploadThing artifacts]
    end

    subgraph Providers[External provider boundary]
      BA[Better Auth]
      DS[DeepSeek via AI SDK]
      CO[Composio and connected tools]
      JS[Native job sources]
      SF[Approved search fallback]
    end

    B -->|HTTPS| N
    B <-->|SSE / polling| SSE
    N --> MOD
    MOD --> PG
    MOD --> UF
    N --> BA
    OD --> TR
    TR --> WK
    WK --> MOD
    WK --> PG
    WK --> DS
    WK --> CO
    WK --> JS
    WK --> SF
```

The application and task entrypoints may be separate deployment artifacts required by their platforms, but they come from one versioned codebase and call the same module contracts. This is not a service split: there is one domain model, one migration stream, and no network API between internal modules.

## Deployment invariants

- Interactive requests remain bounded; long-running, scheduled, and retryable work crosses the Trigger.dev boundary.
- The database is the source of durable business and execution state.
- Application and worker versions are compatibility-checked against schema and event versions during rolling deployment.
- Schema migrations are backward-compatible across the supported rollout window and run before dependent code.
- Secrets are injected from platform secret stores and separated by environment and least-privilege runtime role.
- Preview, development, and production environments do not share credentials, webhooks, object namespaces, or tenant data.
- Provider webhooks terminate at authenticated adapters, persist an inbox receipt, and process idempotently.
- Operator kill switches can disable a provider, capability, action class, source, or autonomous execution globally without a code deployment.

## Scaling path

Scale the modular monolith by stateless application replicas, Trigger.dev concurrency controls, database indexes/connection management, and independently tuned task queues. Extract a service only after measured pressure, isolation, or ownership needs justify the operational cost.

Any extraction must preserve the existing public module contract, event schemas, tenant controls, and one-way GDE/PAR data boundary. Database-per-service, a broker, regional data placement, replicas, and independent GDE deployment are **Open** future decisions, not M0.2 assumptions.

## Deployment failure scenarios

| Scenario | Required response |
|---|---|
| Application version is newer than schema | Readiness check prevents serving incompatible code |
| Worker version cannot understand an event | Leave delivery unacknowledged or dead-letter with alert; never discard silently |
| One provider is unavailable | Open its circuit, preserve state, use only an approved compatible fallback, otherwise pause affected capability |
| Better Auth is unavailable | Existing authorization follows accepted session behavior; no new tenant context is inferred or bypassed |
| Upload succeeds but metadata commit fails | Treat artifact as orphaned, deny access, and clean it through a bounded reconciliation task |
| Webhook is forged or replayed | Reject failed verification; deduplicate valid repeats by provider event ID |
| Deployment happens during executions | Pinned versions and checkpoints remain readable; incompatible work pauses for controlled migration |
| Database is unavailable | Reject mutations, do not call side-effect providers, and show degraded read state only where safe |

## Open operational decisions

The hosting platform is Dokploy, running the Scout container image from GHCR ([ADR 0024](decisions/0024-container-image-and-dokploy-delivery.md)). Regions, recovery objectives, backup policy, connection-pool configuration, environment promotion, alert thresholds, and exact provider fallback catalogs still require later decisions. Trigger.dev task deployment is not part of that image.
