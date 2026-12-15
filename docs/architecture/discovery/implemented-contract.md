# Implemented discovery and matching contract (M3.1, M3.2)

Status: **Established** by [ADR 0048](../decisions/0048-discovery-and-matching-foundation.md) and, for the screens, [ADR 0049](../decisions/0049-opportunities-interface.md). This document describes the code that exists. The M0.4 documents in this folder remain the target architecture; where they differ, this document says what is built today.

## Modules

| Module | Context | Path | Public surface |
|---|---|---|---|
| Discovery | GDE | `src/modules/discovery/` | `server/discovery-commands.ts`: register the bundled catalog, request a refresh, run or fail a sync, reap, change a source's enabled, priority, or paused state, list sources and runs |
| Opportunity Index | GDE | `src/modules/opportunity-index/` | `server/opportunity-commands.ts` (ingest a batch), `server/opportunity-queries.ts` (published opportunity, many, search, matching candidates, statistics), `@types` |
| Matching | PAR | `src/modules/matching/` | `server/actions.ts` (authenticated server actions), `server/search-commands.ts` (task entrypoints), `server/agent-tools.ts` (AI SDK tools bound to a subject) |
| Budget | PAR control | `src/modules/budget/` | `server/budget.ts` (reserve, settle, release, weekly summary) |

Identity gained one read query, `server/agent-roster.ts` (`listReadyAgentUserIds`). The AI center gained `actions/opportunity-match/`, `runWithUsage` on the assistant, and `tools/bound-tools.ts`.

## Data model

| Table | Owner | Purpose | Key constraints |
|---|---|---|---|
| `discovery_source` | Discovery | Registry: adapter, board, instance, organization, priority, enabled, review, policy version, health, failures, circuit, last attempt, success, count, outcome | Id `ats:<adapter>:<token>`; closed adapter, review, and health values |
| `discovery_sync_run` | Discovery | One sync attempt per source and window: work key, trigger, state, attempts, lease, outcome, counters (requests, bytes, received, created, linked, changed, unchanged, closed, reopened, rejected), duration | Unique `work_key` |
| `opportunity` | Opportunity Index | Canonical public opportunity: facts, field evidence, confidence, fingerprints, status, version, timestamps, generated `search_vector` | Indexes on status and sequence, organization and identity, organization and fingerprint, URLs, title, dates, GIN on countries and search vector |
| `opportunity_source_record` | Opportunity Index | One sighting per source listing: status, URLs, content hash, latest normalized listing and raw payload, link rule and rules version | Unique `(source_id, listing_key)` |
| `opportunity_search_run` | Matching | A user's search: trigger, state, work key, terms, plan, input fingerprint, cursor, counters, active and charged time, failure, parent, lease | Unique `work_key`; `user_id` cascade |
| `opportunity_match` | Matching | The current evaluation per user and opportunity, with the evaluated version, input fingerprint, facet snapshot, score, outcome, confidence, and full evaluation | Primary key `(user_id, opportunity_id)` |
| `opportunity_user_state` | Matching | `new`, `saved`, `dismissed`, `applied`, interest flag, dismissed version, presented time | Primary key `(user_id, opportunity_id)` |
| `opportunity_feedback` | Matching | Append-only feedback with opportunity version, organization, countries, evaluation version, score, and session | Trigger allows only one retraction |
| `opportunity_match_analysis` | Matching | Cached AI analysis per user and cache key, with tokens | Unique `(user_id, cache_key)` |
| `autonomous_usage` | Budget | Reservation and settlement per work item and weekly period | Unique `(work_kind, work_id)`; trigger allows one settle or release; charged at most reserved |

Migrations: `0029_discovery_and_matching` and `0030_discovery_and_matching_immutability`. Shared tables contain no user or tenant column.

## Normalization (`opportunity-normalization.1`)

| Field | Source and rule |
|---|---|
| Title | Trailing gender markers, requisition ids, and arrangement suffixes removed. `normalizedTitle` folds accents and expands synonyms (`sr`, `swe`, `front end`, `développeur`). `titleKey` is the sorted level-free core tokens |
| Organization | Careers and job-board descriptors removed. `organizationKey` drops legal suffixes and a leading "the" and joins tokens |
| URLs | HTTPS, lower-case host without `www`, no fragment or credentials, tracking parameters removed, remaining parameters sorted, no trailing slash, at most 2,000 characters |
| Description | Provider plain text or HTML converted to bullet-preserving text, at most 20,000 characters. Responsibilities, requirements, and preferred items come only from recognized headings |
| Skills | A closed vocabulary of 89 skills with aliases. Ambiguous short names (Go, REST, Swift) need a context word. Requirement items give required skills; "nice to have" items give preferred skills |
| Employment, seniority, workplace | Structured values first, then the title, then (workplace only) the first 3,000 description characters. No workplace mode from an address alone |
| Experience years | "N+ years of experience" patterns, 0 to 30 |
| Salary | Structured minimum, maximum, currency, and period. Otherwise a description line with a salary keyword and an explicit currency marker. A bare `$` is not a currency, and no period is inferred from the amount |
| Places | Location labels split on `;`, `|`, ` / `, "or". Remote parts give remote eligibility. Physical parts are resolved through Geography's GeoNames directory: `exact` (country known), `inferred` (dominant city without a country), `country_only`, or `unresolved`. For an explicitly remote role, a country-only place is also remote eligibility |
| Languages, education, sponsorship | Only from requirement statements; sponsorship has explicit offered and not-offered patterns, otherwise `unknown` |
| Dates | Future dates and dates before 2000 are dropped. Expiry is derived as publication plus 120 days |
| Confidence | Share of the 16 canonical fields not `absent` |

## Deduplication (`opportunity-canonicalization.1`)

1. `source_listing`: the same source and listing key stays on its opportunity.
2. `canonical_url`: same canonical or application URL.
3. `cross_source_identity`: same organization key and identity key (organization, title key, place signature) from a source that has not already sighted that opportunity. More than one match stays separate.
4. `content_fingerprint`: same organization key, title key, and description fingerprint (first 400 tokens longer than three characters, at least 30), compatible countries, from another source.
5. Otherwise `new_opportunity`.

Facts come from the highest-confidence sighting. A change in those facts or a reopening increments `version`. Closing is per sighting, and an opportunity closes only when no sighting is open.

## Matching (`relevance.1`)

Outcome: any exclusion from `career-fit.1` or `geography-fit.1` gives `excluded`. Otherwise any review condition gives `review`: theirs, plus `language_requirement_unconfirmed` and `listing_stale`. Otherwise the outcome is `eligible`.

| Component | Weight | Score |
|---|---|---|
| Role | 25 | Best title similarity to a target title or alternative, times the role priority (1, 0.92, 0.85); at least 0.85 times priority on a career-fit title match; semantic relevance times 0.9 when grounded AI analysis is higher |
| Skills | 25 | Required-skill coverage times 0.85, plus up to 0.15 for preferred skills and 0.1 for other profile skills named in the text; without detectable requirements, profile skills named in the text; otherwise unknown |
| Experience | 15 | Mean of seniority (match 1, mismatch 0.2) and years (gap ≤ 0 gives 1, ≤ 1 gives 0.7, ≤ 2 gives 0.4, otherwise 0.1); unknown when neither exists |
| Location | 15 | Eligible by priority (1, 0.85, 0.7; 0.9 without a priority), review 0.5, excluded 0 |
| Compensation | 8 | Meets target 1, meets minimum only 0.75, below minimum 0, otherwise unknown |
| Freshness | 12 | Age since publication or first sighting (≤ 7 days 1, ≤ 30 days 0.75, ≤ 60 days 0.45, else 0.2) times freshness (current 1, aging 0.8, stale 0.4) |

Score = weighted mean of known components times 100, plus learned feedback adjustments, clamped to 0 to 100. Confidence = known weight share times the listing confidence (at least 0.3).

## Search runs

`requestSearch` checks confirmed inputs and a limit of 6 manual or resumed runs per hour, then creates a run and dispatches `matching.run-search`. `runSearch`:

1. Claims the run with a 15-minute lease. A run already finished or claimed returns its committed state.
2. Loads confirmed profile, objectives, and geography. Autonomous runs need a `ready` agent and a 120-second reservation.
3. Builds the plan: role titles and alternatives plus user terms; countries from included places, remote eligibility, and named relocation countries (none when relocation is open to anywhere); remote inclusion; excluded organizations; previous run; whether inputs changed; feedback counts.
4. On its first attempt, registers the bundled source catalog (idempotent; review state untouched, M3.2) and requests a refresh of at most 10 stale sources (no user data is sent).
5. Pages candidates by sequence (200 per page, at most 2,000 per run), skips evaluations whose version and input fingerprint match, evaluates the rest, upserts them, and checkpoints the cursor, counters, and lease. A failed checkpoint means the run was cancelled. Reaching the reserved time stops with `budget_paused`.
6. Enriches up to `MATCH_ASSIST_MAX_CALLS_PER_RUN` ambiguous candidates when consent allows.
7. Settles autonomous time. A manual run that dispatched source syncs schedules one `follow_up` run 10 minutes later.

Resuming creates a `resumed` run that continues from the parent's cursor when the input fingerprint is unchanged. Cancelling moves a queued or running run to `cancelled`, cancels its Trigger.dev run, and releases the reservation.

## Trigger.dev tasks

| Task | Schedule or trigger | Bounds | Recovery |
|---|---|---|---|
| `discovery.sync-source` | Dispatched per due source | Queue `discovery-source-sync`, concurrency 4, key per source; 3 attempts; 600 s | Retryable outcomes requeue the run and retry; `onFailure` finalizes it |
| `discovery.refresh-sources` | Every 3 hours | At most 40 sources; one run per source per 12-hour window | Idempotent work keys |
| `discovery.reap-sync-runs` | Every 30 minutes | Expired leases | Marks interrupted runs failed |
| `matching.run-search` | Dispatched per search | Queue `matching-search`, concurrency 10, key per user; 2 attempts; 900 s | Lease, checkpoint, `onFailure` marks failed and releases budget |
| `matching.scheduled-searches` | Hourly | 50 users per page, 20 pages; once per 24 hours per user; only with `DISCOVERY_SCHEDULED_RUNS=enabled` | Reaps expired search leases first |

## Backend contracts

All actions are in `src/modules/matching/server/actions.ts`, take untrusted input, validate it with Zod, take identity from the session, and return `{ ok: true, value } | { ok: false, error }`. Errors: `invalid_input`, `unauthenticated`, `not_found`, `inputs_missing`, `rate_limited`, `store_unavailable`, `dispatch_failed`, `not_cancellable`, `not_resumable`.

| Action | Input | Returns |
|---|---|---|
| `startOpportunitySearch` | `{ terms?: string[] }` (at most 10, 2 to 60 characters) | Search run |
| `previewOpportunitySearch` (M3.2) | None | The plan the next search would use, with learned signals; `inputs_missing` without confirmed inputs |
| `getOpportunitySearchStatus`, `cancelOpportunitySearch`, `resumeOpportunitySearch` | `{ runId }` | Search run |
| `listOpportunitySearchHistory` | `{ limit? }` | Search runs |
| `listDiscoveredOpportunities` | `{ outcomes?, states?, minimumScore?, workplaceModes?, countryCodes?, query?, onlyNew?, sort?: "score" | "recent", cursor?, limit? }` | `OpportunityPage` of `OpportunityCard` |
| `getDiscoveredOpportunity` | `{ opportunityId }` | `OpportunityDetail`: card, description, sections, skills, evaluation, feedback |
| `recordOpportunityFeedback` | `{ opportunityId, kind }` | Feedback and resulting state |
| `saveOpportunity`, `dismissOpportunity` | `{ opportunityId }` | Feedback and resulting state |
| `retractOpportunityFeedback` | `{ feedbackId }` | Retracted feedback and resulting state |
| `markOpportunitiesPresented` | `{ opportunityIds }` | Count marked (own evaluations only) |
| `getLearnedSearchSignals` | None | Signals with their feedback |
| `getDiscoveryStatistics` | None | Index coverage, user counts, weekly autonomous usage |

`OpportunityCard` is shaped for a feed post: organization, website (for a logo), title, department, places, workplace mode, employment type, seniority, salary, excerpt, publication and first-seen dates, freshness, verification, provenance (channel, provider, board, label, source URL, first and last seen), application URL, match outcome, score, confidence, top three reasons and concerns, state, `isNew`, and `changedSinceDismissal`.

Search preferences are not duplicated. They are the confirmed career objectives and geographic target, changed through their existing actions. A change produces a new input fingerprint, so the next run re-evaluates.

## Agent operations

`createAgentOperations` defines a closed catalog of ten operations: `plan_job_search`, `start_discovery_run`, `get_discovery_status`, `resume_discovery_run`, `list_new_opportunities`, `explain_opportunity_match`, `record_opportunity_feedback`, `get_search_history`, `get_learned_preferences`, `get_discovery_statistics`. `getDiscoveryAgentTools(subject)` binds them to the authenticated subject as AI SDK tools. No input carries a user id. No operation causes an external side effect (BR-040). No conversation module calls them yet.

## Observability

Structured JSON lines: `discovery.catalog.synced`, `discovery.refresh.planned`, `discovery.sync.completed` (with counters, bytes, and duration), `discovery.sync.retrying`, `discovery.sync.failed`, `discovery.sync.skipped`, `discovery.sync.reaped`, `discovery.source.updated`, `matching.search.<state>` (with evaluated, reused, new matches, AI calls, active and charged time), `matching.search.cancelled`, `matching.search.refresh_failed`, `matching.assist.failed`, and `assistant_ai.call` (with tokens). Counters are also persisted on runs. Logs carry no profile content, search terms, or user names.

## Status

| Capability | Status |
|---|---|
| Provider-independent source contract, registry, policy, circuit, planner | Implemented and tested |
| Greenhouse, Lever, Ashby adapters | Implemented, tested with documented payloads, verified live (417 listings) |
| Normalization, deduplication, ingestion, closure, freshness | Implemented and tested in memory; PostgreSQL concurrency test written, not run |
| Full-text candidate retrieval | Implemented; PostgreSQL test written, not run |
| Hard filters, relevance scoring, explanations, cards, provenance | Implemented and tested |
| AI enrichment | Implemented and tested with a fake model; off until `MATCH_ASSIST_MAX_CALLS_PER_RUN` is set; not exercised against DeepSeek |
| Search runs, checkpoints, resume, cancel, reuse, follow-up | Implemented and tested in memory |
| Feedback, learned signals, state | Implemented and tested; trigger tested only in the database-gated test |
| Weekly autonomous budget | Implemented and tested; period rule provisional (DEC-043) |
| Trigger.dev tasks | Implemented and type-checked; not run on a Trigger.dev worker in this session |
| Agent tools | Implemented and tested as operations; no conversation consumer |
| Migrations | Generated and checked; not applied |
| Production source approval | Blocked on DEC-040 |
| LinkedIn, Gmail, Outlook discovery | Blocked on DEC-100 and DEC-101; no compliant capability |
| Paid fallback search | Planned; DEC-042 Open |
| Cost Guard money ledger for shared discovery | Planned |
| Observation history beyond the latest payload | Planned |
| Unaccented full-text search | Planned; needs the `unaccent` extension |
| Feed, detail, search, history, learned preferences, statistics, overview preview | Implemented in M3.2 ([ADR 0049](../decisions/0049-opportunities-interface.md)); screen data through `server/queries.ts`, mutations through `server/actions.ts` |
| Screens exercised with real opportunities in a browser | Not yet: the development index was empty when the screens were first opened |
| Organization logos from favicons | Not built; monograms until a favicon decision |
