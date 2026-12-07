# 0007: Persistent intelligence and context compilation

Status: **Accepted**
Date: 2026-12-07

## Context

Scout must remember verified evidence, preferences, interactions, outcomes, decisions, reusable procedures, and execution state across sessions. It must reuse prior work before spending tokens, learn without rewriting facts or authority, and retrieve relevant context without mixing shared public intelligence with tenant-private intelligence.

The accepted stack already provides Neon PostgreSQL and Drizzle. Adding a separate vector database, cache server, knowledge graph, or memory service would introduce another consistency and isolation boundary before measured need exists.

## Decision

Store canonical memory, provenance, dependency edges, cache metadata, processing checkpoints, and derived vector indexes in the existing Neon PostgreSQL database. Use Drizzle-owned schemas and migrations when implementation is authorized. Enable pgvector in that database for derived embeddings; pgvector rows are rebuildable retrieval indexes and never canonical memory.

Maintain two structurally separate sensitivity domains with capability ownership inside them:

- **shared non-personal intelligence** contains source-backed public facts and knowledge owned by the Global Discovery Engine, plus immutable Scout-released procedures owned by the Skills module;
- **private intelligence**, owned by the Personal Agent Runtime, contains tenant evidence, preferences, episodes, decisions, feedback, outcomes, inferences, working state, and tenant adaptations.

Shared intelligence cannot reference private records or be derived from private behavior. Private intelligence may reference immutable shared versions. Public, global-procedural, and private cache entries, embeddings, dependency graphs, retrieval queries, and processing checkpoints use owner-specific repositories and namespaces; all private forms are physically separate from both shared forms.

Represent semantic, episodic, procedural, decision, knowledge, and working memory as explicit typed records with provenance, confidence or verification, freshness, validity, sensitivity, version, and correction state. Use append-only observations and immutable versions for evidence and executable artifacts; correction creates a superseding version and deletion removes future influence through dependency invalidation.

Compile model context through a deterministic, versioned Context Compiler. It applies a reuse-first plan, tenant and audience filters, hybrid structured/lexical/vector retrieval, stable reranking, conflict handling, and a hard token budget. Each compiled context has a manifest that identifies all included memory versions, provenance, compiler configuration, and truncation decisions.

Learning produces proposals from feedback and outcomes. Deterministic validation promotes proposals into memory or skill candidates. Learning cannot alter verified facts, consent, policy, connector scope, mode, budgets, or execution grants. Skill versions are immutable, explicitly activated, pinned by executions, and recoverable from durable checkpoints.

## Consequences

- Neon remains the only required intelligence persistence service; transactional invalidation and checkpoints share the existing outbox model.
- Scope is enforced before candidate retrieval, including vector search, so private records cannot become public candidates and tenants cannot become candidates for one another.
- Cache reuse is safe only when the dependency snapshot, scope, algorithm, prompt, model, skill, compiler, and budget versions still match.
- Incremental processors can resume idempotently from durable watermarks and rebuild embeddings or caches without losing canonical memory.
- Context compilation and learning are explainable from stored manifests and versions.
- Exact embedding model, dimensions, index parameters, model token ceilings, retention periods, and numeric efficiency targets remain configuration or later operational decisions; missing required configuration fails closed.
- This record authorizes documentation only. It creates no extension, schema, migration, database, dependency, job, or application code.

## Alternatives considered

- A managed vector database: rejected because it adds a second data and tenancy boundary without current scale evidence.
- Redis or another external cache: rejected because correctness depends on transactional dependencies and durable recovery, while PostgreSQL is sufficient for the initial design.
- One mixed memory and embedding table with optional tenant columns: rejected because a missing predicate could expose private candidates to public or cross-tenant retrieval.
- Full prompt replay as memory: rejected because it is opaque, expensive, hard to correct, and cannot provide typed provenance or deletion.
- Self-modifying executable skills: rejected because model-generated procedures cannot grant themselves authority or bypass validation and activation.

## Verification

The [persistent intelligence documentation](../intelligence/README.md) defines memory types, data contracts, isolation, caching, invalidation, retrieval, learning, skill versioning, recovery, measures, and failure behavior. Architecture criteria ARC-070 through ARC-096 define implementation evidence. This decision introduces no implementation or dependency installation.
