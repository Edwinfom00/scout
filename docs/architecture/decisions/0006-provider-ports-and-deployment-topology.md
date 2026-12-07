# 0006: Provider ports and deployment topology

Status: **Accepted**
Date: 2026-12-07

## Context

ADR 0001 validates vendors but requires Scout's feature boundaries to remain independent of vendor SDKs. Providers have materially different scopes, provenance, idempotency, reconciliation, and failure modes. Scout also needs an initial runtime topology that supports interactive requests and durable work without turning logical modules into microservices.

## Decision

Place each vendor behind a Scout-owned, capability-specific port declared by the consuming module. Normalize outcomes and failure classes; do not expose vendor types to domain code or hide incompatible semantics behind one generic provider interface.

Maintain a capability registry containing verification, scopes, modes, schemas, side-effect class, idempotency and reconciliation support, retry policy, sensitivity, health, and enabled state. Provider configuration does not itself grant user authority.

Deploy from one codebase as:

- a Next.js application boundary for interactive delivery, reads, commands, and SSE projections;
- Trigger.dev task entrypoints for scheduled, long-running, and retryable work;
- one Neon PostgreSQL business and execution store;
- managed vendor boundaries for identity, models, connections, files, geographic UI data, job sources, and approved search fallbacks.

Internal modules communicate in process or through the established event path, not private network APIs. Scale replicas and task concurrency before extracting services.

## Consequences

- Replacing a vendor affects an adapter and compatibility verification rather than product rules.
- Fallbacks must be explicitly approved and capability-compatible; they cannot weaken consent, provenance, or safety.
- Application and worker artifacts must remain schema, event, and checkpoint compatible.
- Secrets and provider webhooks are isolated at adapter boundaries.
- Hosting, region, disaster recovery, and sizing remain later operational decisions.
- Daytona remains optional and absent from the required topology.

## Alternatives considered

- Import vendor SDKs directly throughout feature modules: rejected because it couples product rules and data types to vendors.
- One generic provider interface: rejected because it would obscure capability-specific authorization and failure semantics.
- Separate service per adapter or domain module: rejected because there is no measured operational need.
- Make Daytona a mandatory execution tier: rejected consistently with ADR 0001 and the MVP non-goals.

## Verification

The [providers and deployment specification](../providers-and-deployment.md) defines port contracts, topology, invariants, scaling, and failure behavior. Architecture criteria ARC-040 through ARC-045 define adapter and deployment checks. This decision creates no provider account, secret, deployment, or infrastructure.
