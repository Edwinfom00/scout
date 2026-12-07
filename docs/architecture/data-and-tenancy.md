# Data ownership, identity, and tenancy

Status: **Established through M0.3**; the `personal` and `control` partitions gain M0.10 records listed below.

## Persistent identity model

Authentication proves a current actor; it is not the agent's durable identity. Scout maintains separate identifiers:

```mermaid
erDiagram
    ACCOUNT ||--o{ TENANT_MEMBERSHIP : authenticates
    TENANT ||--o{ TENANT_MEMBERSHIP : authorizes
    TENANT ||--|| PERSONAL_AGENT : owns
    PERSONAL_AGENT ||--o{ EXECUTION : performs
    PERSONAL_AGENT ||--o{ POLICY_VERSION : governed_by
    PERSONAL_AGENT ||--o{ PRIVATE_INTELLIGENCE : remembers
```

- `account_id` identifies a human login managed through the identity boundary.
- `tenant_id` is the mandatory ownership partition for private business data.
- `agent_id` identifies the persistent Personal Agent Runtime and remains stable across sessions, policy versions, connectors, model changes, and executions.
- `session_id` is short-lived authentication context.
- `execution_id` identifies one durable attempt graph; retries do not create a new personal agent.

The MVP supports one active owner and one personal agent per tenant. The membership model is retained so authorization is explicit, but it does not expose multi-user workspace behavior or authorize the recruiter/team product excluded by M0.1.

Account deletion, reauthentication, or provider relinking must not silently transfer an agent. Ownership transfer and account merging are **Open** product operations and remain unavailable until accepted.

## Tenant-context resolution

Every private command, query, job, event, and realtime subscription carries a server-resolved `TenantContext`:

```text
TenantContext {
  tenantId
  agentId
  actorId
  authorityKind: user | system
  requestOrExecutionId
}
```

Interactive context is derived from a valid session and membership lookup. Background context is reconstructed from an immutable execution record created under a valid interactive or scheduled authorization. A payload-supplied tenant, agent, account, or role is never trusted.

System authority means Scout is continuing previously authorized work; it does not bypass tenant scope, policy, consent, budget, or action-class checks.

## Logical database partitions

Scout uses one Neon PostgreSQL database initially, accessed through Drizzle repositories and migrations. Logical schemas or equivalently enforced table namespaces make ownership reviewable:

| Partition | Owner | Representative data | Tenant rule |
|---|---|---|---|
| `identity` | Identity | accounts, tenants, memberships, personal agents, session references | Membership and agent rows bind to a tenant; raw provider credentials are not stored here |
| `global_discovery` | Discovery and Opportunity Index | sources, source records, canonical opportunities, public memory, provenance, freshness, dedupe links, public cache and embeddings | Must contain no tenant-identifying or private activity fields |
| `personal` | PAR feature owners | profiles, artifacts metadata, CVs (uploaded and generated), targets, geography, templates, private matches, typed private memory, provenance, cache, embeddings, context manifests, learning and consolidation, persona versions, onboarding progress, agent sessions and conversation turns, recommendations, notifications | Every root row has non-null `tenant_id`; child ownership is provable by key path |
| `control` | Delegation, Consent, Budget, Execution, Skills | policy versions, approvals, AI processing consents, grants, ledgers, reservations, executions, steps, checkpoints, action history, immutable skill versions and evaluations | Every personal control row has non-null `tenant_id` and normally `agent_id`; global platform skill definitions contain no tenant-derived content |
| `messaging` | Event infrastructure | outbox, inbox receipts, delivery cursors | Private envelopes carry tenant scope; global envelopes are structurally non-personal |
| `audit` | Audit | immutable event metadata and audience-safe projections | Private records are tenant-scoped; sensitive payloads are minimized and separately protected |

Names are architectural namespaces, not authorization to create schemas or tables during M0.2.

## Table and migration ownership

1. Every table has exactly one owning module recorded in schema documentation.
2. Only the owner repository writes the table and issues its migrations.
3. Cross-module foreign keys may reference stable public identities, but they do not grant direct read or write access.
4. Private-to-global references are allowed, such as a private match referring to a canonical opportunity. Global-to-private references are forbidden.
5. Cross-module projections are built through owner queries or event-fed read models. Ad hoc joins across ownership boundaries are not application contracts.
6. Multi-owner state changes use an application transaction only when all participating owner commands support the transaction boundary. Otherwise they use an outbox event and explicit eventual consistency.
7. Migrations ship before code that relies on them and include compatibility and rollback or forward-repair notes.

## Isolation controls

Tenant isolation uses defense in depth:

- trusted server context supplies tenant identity;
- repository APIs require a `TenantContext` rather than a bare tenant string;
- queries include the tenant predicate even when selecting by globally unique row ID;
- database constraints keep tenant keys non-null and make parent-child tenant mismatches impossible;
- uniqueness and idempotency keys are scoped to the tenant unless a global invariant explicitly owns them;
- background payloads contain opaque execution identifiers, then reload tenant context from control records;
- cache, log, metric, object key, and realtime channel namespaces include tenant scope without exposing sensitive identifiers publicly;
- authorization tests attempt cross-tenant reads, writes, retries, subscriptions, exports, and deletions.

Database row-level security is **Proposed** as an additional control, not a substitute for repository scoping. Its use requires an implementation decision covering connection pooling, migration roles, background workers, and testability.

## Secrets and large artifacts

Provider-supported secure stores own delegated credentials. Scout stores only connection identifiers, declared scopes, status, and audit-safe metadata. The client and model never receive provider credentials.

UploadThing owns file transfer/storage mechanics; the CVs and Files module owns tenant-scoped artifact metadata, hashes, version links, processing state, and authorization. Signed access is short-lived and issued only after tenant authorization. Extracted text and derived facts follow the same private ownership as the source artifact.

## Consistency and history

- Approved policy, consent, template, skill, and CV versions are immutable. Changes create new versions.
- Mutable aggregates use optimistic concurrency or an equivalent version check.
- A command and its outbox events commit atomically.
- An external response is not durable until the owning module records it with action history.
- Budget consumption and action-history claims use atomic database operations so concurrent workers cannot overspend or duplicate a side effect.
- Timestamps use UTC for storage; user timezone is input to a separately accepted reset policy, not inferred from server locale.

## Export, correction, and deletion

Export and deletion are tenant-scoped workflows owned by the PAR, with module owners contributing data through contracts. A deletion request first narrows authority and cancels or pauses affected work, then removes or irreversibly anonymizes private data and artifacts according to the accepted retention policy.

Audit integrity does not justify retaining unrestricted personal payloads. Audit records minimize content, refer to immutable hashes where sufficient, and support payload redaction or pseudonymization while preserving the fact and ordering of an action where legally permitted. Exact retention periods and exceptions remain **Open** and must be accepted before implementation.

Deleting personal intelligence must not delete global opportunity facts. Deleting the only private provenance for a user-supplied opportunity requires the GDE to reassess whether that record has an independent public basis; otherwise it is removed from global publication.

## Data invariants

1. Every private row is attributable to exactly one tenant.
2. Every tenant has at most one active personal agent in the MVP.
3. Global opportunity storage contains no tenant, agent, match, action, communication, or learned-preference data.
4. Approved or executed artifacts are immutable and content-addressable by stored hash.
5. No session, connector account, provider run, or model thread is the persistent agent identity.
6. No cache, event, audit projection, or object-store key weakens the ownership rule of its source data.
7. Public and private memory, dependency, cache, embedding, and processing records use separate physical tables and owner repositories; private vector candidates are tenant-scoped before search.
8. Embeddings and cached artifacts are derived and rebuildable; neither is canonical memory or provenance.

## Failure scenarios

| Scenario | Required response |
|---|---|
| Session maps to no active membership | Deny private access and do not infer a tenant from request data |
| Worker payload contains a stale or forged tenant | Reload from `execution_id`; reject mismatch; record security audit |
| Cross-tenant foreign key or write is attempted | Database constraint or repository guard rejects the transaction |
| Connection credential is exposed by a provider response | Redact, do not persist in normal logs, rotate/revoke through the provider path, and record an incident |
| Deletion collides with running work | Revoke authority first, stop safely, record already-completed external actions, then continue deletion |
| Migration partially applies | Keep dependent code inactive; use migration repair procedure; never use schema push in production |
