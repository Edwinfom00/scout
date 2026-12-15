# Discovery infrastructure

Status: **Established for M0.4**. Source catalogs, legal approvals, numeric limits, and runtime activation remain **Open** unless explicitly accepted elsewhere. M3.1 implemented a first slice in development ([ADR 0048](../decisions/0048-discovery-and-matching-foundation.md), [implemented contract](implemented-contract.md)); production retrieval stays disabled until DEC-040 approves sources.

M0.4 specifies the Global Discovery Engine (GDE) contracts and its one-way relationship with private PAR intelligence. M0.4 itself authorized documentation only. Application code, tables, and tasks for discovery exist since the explicit M3.1 request; browser automation, crawl libraries, provider accounts, and paid fallbacks remain unauthorized.

## Map

| Document | Source of truth for |
|---|---|
| [Source registry and adapters](source-registry-and-adapters.md) | Source onboarding, public ATS adapters, registry state, policy, and retrieval contracts |
| [Retrieval, extraction, and synchronization](retrieval-extraction-and-synchronization.md) | Cost-ordered retrieval, structured extraction, durable incremental sync, provenance, and deduplication |
| [Geography and matching](geography-and-matching.md) | MapLibre targeting, remote and work-authorization facts, and deterministic-first retrieval |
| [Compliance, cost, and recovery](compliance-cost-and-recovery.md) | Compliance gates, rate limits, budgets, failure handling, and measurable discovery costs |
| [Implemented contract (M3.1)](implemented-contract.md) | What is built: modules, tables, normalization, deduplication, scoring, search runs, tasks, actions, agent operations, and status |
| [JobPilot capability mapping](jobpilot-capability-mapping.md) | Audit of JobPilot's discovery, what was reused or rejected, and sources investigated but not integrated |

## Established M0.4 contracts

1. GDE source planning and shared indexing use only public, independently verifiable opportunity facts; GDE has no dependency on PAR.
2. Authorized native sources and the existing shared index precede approved external-search fallbacks, as required by BR-010 and AC-014.
3. Retrieval escalates from reusable/current structured evidence through bounded native HTTP and static parsing, then dynamic rendering and AI extraction only when needed. External providers are last-resort, budget- and approval-gated fallbacks.
4. Every source record retains provenance and history; canonicalization links duplicates without deleting or overwriting source observations.
5. Geographic visualization is a MapLibre client concern. Target policy, eligibility, and ranking are validated deterministically in server-side feature modules.
6. PostgreSQL full-text search narrows and ranks lexical candidates before optional pgvector similarity can refine private matching. Vector similarity never establishes eligibility or truth.
7. Reusable public extraction knowledge is GDE-owned; executable extraction procedures are Skills-owned immutable versions. Tenant email discoveries and their derivatives remain private to PAR.
8. Every retrieval and extraction step is bounded, observable, resumable, and accounted for independently from tenant authority and personal autonomous-time accounting.

## Open configuration preserved

- Which ATSs, job boards, sources, fallback providers, and source operations are enabled.
- Per-source legal/contractual review, scope, permitted storage, rate policy, and user-agent/contact requirements.
- Monetary and token ceilings, crawl-size limits, freshness intervals, matching thresholds, and numeric service targets.
- Geocoding and map-data provider, country/city reference data, and any future spatial database extension.
- Email connector catalog, scopes, retention, and supported import workflow.
- Any private search behavior that sends user targeting or profile information outside Scout.

The Cheerio, Crawlee, and Playwright stage bindings are recorded as **Proposed** in [ADR 0013](../decisions/0013-discovery-retrieval-stage-bindings.md). An unaccepted choice stays disabled. A source existing in the registry or a library being named here does not grant legal permission, user consent, or installation authorization.

## Reading path

Start with [source registry and adapters](source-registry-and-adapters.md), then [retrieval and synchronization](retrieval-extraction-and-synchronization.md). Read [geography and matching](geography-and-matching.md) for PAR consumers and [compliance, cost, and recovery](compliance-cost-and-recovery.md) before enabling recurring work.
