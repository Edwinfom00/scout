# 0002: Modular monolith and runtime boundaries

Status: **Accepted**
Date: 2026-12-07

## Context

Scout has many product capabilities but no implementation or demonstrated independent scaling need. It must keep a shared opportunity index separate from tenant-private judgment and execution. Premature services would add network contracts, distributed transactions, deployments, and operational ownership before those costs solve a measured problem.

## Decision

Build Scout initially as a feature-oriented modular monolith from one versioned codebase and one migration stream.

Establish two bounded contexts:

- the Global Discovery Engine owns non-personal source retrieval and canonical opportunity facts;
- the Personal Agent Runtime owns tenant-private evidence, matching, intelligence, delegation, actions, and learning.

The PAR may consume published GDE facts. The GDE must not depend on the PAR or receive private data. Interactive Next.js entrypoints and Trigger.dev task entrypoints may deploy through their respective runtime boundaries, but they call the same application and domain module contracts and are not separate domain services.

Modules expose commands, queries, and versioned events. Cross-module internal imports and table access are forbidden. Extraction to a service requires a later accepted decision backed by measured scaling, isolation, regulatory, or ownership pressure.

## Consequences

- Product capability owns code and data rather than technical-layer buckets.
- Most consistency rules can use local transactions, while the outbox handles asynchronous follow-up.
- GDE/PAR privacy is enforced as an architectural dependency and data boundary, not a deployment assumption.
- Application and background runtimes must preserve compatible module, schema, event, and checkpoint versions.
- Independent deployment and scaling of internal modules are deferred.

## Alternatives considered

- Microservices per capability: rejected because Scout has no operational evidence that justifies distributed-system cost.
- One unstructured application: rejected because it would not make ownership or the global/private boundary enforceable.
- Separate GDE service immediately: rejected because logical isolation and one-way contracts provide the required boundary without early network and data duplication.

## Verification

The [system overview](../system-overview.md), [domain module map](../domain-modules.md), and architecture criteria ARC-001 through ARC-005 define the enforceable boundary and dependency checks. This decision authorizes no scaffolding or deployment.
