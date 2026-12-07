# Persistent intelligence architecture

Status: **Established for M0.3**, except items explicitly marked **Proposed** or **Open**.

M0.3 defines persistent intelligence contracts. It authorizes documentation and [ADR 0007](../decisions/0007-persistent-intelligence-and-context-compilation.md) only. It does not authorize application code, dependencies, pgvector activation, schemas, migrations, databases, provider accounts, jobs, or infrastructure.

## Map

| Document | Source of truth for |
|---|---|
| [Memory model and isolation](memory-model-and-isolation.md) | Memory taxonomy, public/private ownership, logical data model, provenance, confidence, freshness, correction, and deletion |
| [Cache and incremental processing](cache-and-incremental-processing.md) | Intelligence Cache, dependency invalidation, incremental processors, and deterministic reuse |
| [Context Compiler and retrieval](context-compiler-and-retrieval.md) | Retrieval contracts, hybrid search, stable ranking, token budgets, and context manifests |
| [Learning, skills, and consolidation](learning-skills-and-consolidation.md) | Feedback learning, skill acquisition and versioning, consolidation, and promotion rules |
| [Recovery and efficiency](recovery-and-efficiency.md) | Durable checkpoints, idempotent recovery, failure scenarios, and measurable indicators |
| [Discovery infrastructure](../discovery/README.md) | Public knowledge inputs, GDE extraction cache, and the GDE/PAR boundary for private discoveries |
| [Architecture acceptance criteria](../acceptance-criteria.md#m03-persistent-intelligence) | Verifiable M0.3 implementation constraints |

## Reading paths

- A schema or repository change starts with the memory ownership and logical data model, then follows the owning module and migration rules.
- A retrieval or model call starts with reuse and invalidation, then the Context Compiler contract.
- A learning or skill change starts with signal classification and promotion rules, then checkpoint and recovery behavior.
- A correction, export, or deletion change starts with private ownership and propagates through every dependency, cache, embedding, context, consolidation, and checkpoint projection.

## M0.3 established decisions

1. Canonical intelligence, derived indexes, cache metadata, and processing state use Neon PostgreSQL through Drizzle ownership boundaries; pgvector is the only vector index.
2. Public GDE intelligence and tenant-private PAR intelligence are separate repositories, tables, indexes, cache namespaces, dependency graphs, and retrieval paths.
3. Semantic, episodic, procedural, decision, knowledge, and working memory have explicit types and lifecycle rules; a chat transcript is not the memory model.
4. Reuse of valid artifacts precedes incremental recomputation, retrieval, and new model inference.
5. All reusable artifacts declare direct dependencies. Corrections, deletions, new versions, freshness changes, and configuration changes invalidate dependent artifacts.
6. Context compilation is deterministic for a stored candidate set, versions, configuration, clock, and tokenizer. It always produces an inspectable manifest.
7. Learning produces reversible proposals. It cannot rewrite verified evidence or expand authority.
8. Skill versions and processing checkpoints are immutable, version-compatible, and pinned by executions.

## M0.4 discovery integration

1. GDE extraction artifacts, public knowledge, embeddings, cache entries, and checkpoints use only public source dependencies and the GDE-owned namespace.
2. Extraction skills are immutable Skills-module versions; reusable public knowledge remains source-backed GDE data.
3. Private email discoveries, their extraction results, and tenant-specific matching remain PAR-private and cannot flow into GDE processing.
4. Discovery reuses versioned artifacts only after dependency, freshness, source policy, and cost validation.

## Preserved open configuration

- Exact private-data retention and legal exceptions remain **Open**.
- Embedding provider/model, dimensions, distance metric, and pgvector index parameters remain implementation configuration subject to compatibility tests.
- Numeric token ceilings and per-skill allocations remain versioned cost configuration; no value is invented by M0.3.
- Efficiency target values beyond correctness invariants require workload baselines before release gating.
