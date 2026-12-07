# 0003: Persistent agent identity and tenant isolation

Status: **Accepted**
Date: 2026-12-07

## Context

Scout must remember and execute across browser sessions while keeping all personal data and activity isolated. Authentication sessions, provider accounts, model conversations, and job runs are transient and cannot serve as the agent's identity. The MVP serves an individual user but should enforce ownership explicitly rather than embed user IDs inconsistently in each feature.

## Decision

Represent account, tenant, persistent personal agent, session, and execution as distinct identities.

Every tenant has at most one active personal agent in the MVP. Private business and control data is owned by a non-null `tenant_id`, with `agent_id` where agent continuity matters. Trusted server code derives tenant and agent context from authenticated membership or reloads it from a durable execution; client and job payload ownership fields are untrusted.

Use one Neon PostgreSQL database initially, partitioned by logical schema/table ownership. Modules own their tables and migrations. Private-to-global references are allowed, while global-to-private references and GDE storage of personal data are forbidden. Repository scoping, constraints, cache/event/object namespaces, and cross-tenant tests provide defense in depth. Database row-level security remains proposed pending a separate implementation assessment.

## Consequences

- Agent memory, policy, and executions survive session and provider changes.
- Every private access path requires explicit tenant context, including background jobs, events, caches, exports, deletion, and realtime.
- The MVP remains a single-user product even though membership is modeled explicitly.
- Account transfer and merge operations remain disabled until product semantics are accepted.
- One database keeps transactions and operations tractable, while ownership boundaries preserve a future extraction path.

## Alternatives considered

- Use authenticated user ID as every ownership and agent identifier: rejected because it couples durable domain identity to an identity provider and obscures system execution.
- Use a provider or model thread ID as agent identity: rejected because vendors and conversations are replaceable and transient.
- Database per tenant: rejected because the MVP has no isolation or scale requirement that justifies migration and operational complexity.
- Application filtering alone: rejected because isolation needs repository, constraint, job, cache, event, and test controls.

## Verification

The [data and tenancy specification](../data-and-tenancy.md) defines identifiers, partitions, ownership rules, and failure behavior. Architecture criteria ARC-010 through ARC-015 and ARC-050 through ARC-053 define implementation evidence. No database is initialized by this decision.
