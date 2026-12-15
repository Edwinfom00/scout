# JobPilot capability mapping and source investigation

Status: **Established** as the evidence for [ADR 0048](../decisions/0048-discovery-and-matching-foundation.md). Audited 2026-12-15 against the JobPilot repository (`job-pilot`, commit `dbcf328`), reading its source, not only its documentation. JobPilot is a functional reference, not Scout's architecture.

## JobPilot implementation in brief

JobPilot's discovery (`src/modules/job-discovery/`, about 9,400 lines) runs once per user after onboarding and on schedules. One Trigger.dev task plans up to 18 queries (with AI or deterministic fallback), calls up to 15 connectors per query, normalizes and deduplicates in memory, pre-scores, ranks semantically with TF-IDF, sends up to 16 finalists to an AI match analysis, and writes `job`, `job_source_occurrence`, `job_match`, and `job_recommendation`. Every weight and limit lives in `domain/config.ts`. Tests are offline unit tests plus a live script.

## Capability mapping

| JobPilot capability | Where and how | Limitations found | Scout equivalent | Action |
|---|---|---|---|---|
| Search orchestration | `services/pipeline.service.ts`: per-user run that fetches every connector for every planned query | The same public boards are fetched again for each user and query; one run is one large task | `discovery` sync per board (shared) plus `matching` search per user over the index | Rebuilt |
| Source connectors | `sources/*.source.ts`, a `JobSourceConnector` with `supports()` and `search()` | Boards fetched whole, then filtered by query; no per-source review, health, or circuit | `SourceAdapter.fetchBoard` with Zod response schemas, a registry table, review state, health, and circuit | Adapted (Greenhouse, Lever, Ashby) |
| Board seed list | `sources/board-registry.ts`: 62 seeds with region tags | Several tokens return 404 today (Postman, Flutterwave, Deel, Andela, most African Lever boards) | `discovery/data/source-catalog.json`, 27 boards checked live on 2026-12-15 | Adapted |
| LinkedIn | `sources/linkedin.source.ts` reads `linkedin.com/jobs-guest/...` HTML | Unauthenticated scraping of LinkedIn pages; not a permitted capability | None (BR-015, AC-052) | Not ported |
| Indeed | `sources/indeed.source.ts` parses `window.mosaic.providerData` from search pages | HTML scraping of a site whose terms restrict automated access | None | Not ported |
| Aggregators (Remotive, RemoteOK, Jobicy, Himalayas, Arbeitnow, The Muse, Adzuna, ReliefWeb) | One connector each; some need keys | Each needs a terms review; some forbid redistribution | Same adapter contract can host them after DEC-040 review | Planned |
| Regional boards and structured pages | RSS and JSON-LD `JobPosting` parsing, detail-page following | Per-site terms unknown; crawling needs ADR 0013 libraries | Not built (DEC-041 Proposed) | Planned |
| SSRF guard | `crawling/url-guard.ts`: protocol, private ranges, DNS checks | Needed because URLs come from feeds and users | Registered-origin allowlist per adapter, redirects to another origin refused | Adapted (stricter for fixed APIs) |
| Rate limiting and fetch | `crawling/fetcher.ts`, per-domain spacing, per-run cache | In-process only | Bounded retries, `Retry-After`, Trigger.dev queue concurrency per source, circuit breaker | Adapted |
| Normalization | `normalization/*`: title, company, URL, salary, location, employment, seniority, work mode, skills | Infers a pay period from the amount and a seniority from years; maps apprenticeship to internship | `opportunity-index/server/normalization/*` with field provenance; no inference of unknown values | Adapted |
| Deduplication | `deduplication/deduplicate.ts`: source id, URL, content hash, fingerprint, fuzzy body | In-memory per run; the fingerprint merges distinct openings at one company | Persistent canonicalization with link rules, cross-source only for identity and content | Rebuilt |
| Hard filter | `filtering/hard-filter.ts` | Duplicates rules Scout already owns in Targeting and Geography | `career-fit.1` and `geography-fit.1` reused unchanged | Reused Scout contracts |
| Pre-score and ranking | `scoring/pre-score.ts`, `ranking/rank.ts`, nine weighted dimensions, proximity tiers | Unknown values receive fixed partial credit, which inflates scores | `relevance.1`: unknown components excluded from the mean and lower confidence | Adapted |
| Semantic rank | `scoring/semantic.ts`, TF-IDF cosine | Bag of words over the profile | PostgreSQL full-text retrieval; pgvector deferred (DEC-048) | Rebuilt |
| AI match analysis | `src/modules/ai` agents for finalists | Up to 16 calls a run, no grounding check | Ambiguous candidates only, operator limit, consent check, verbatim-quote grounding, cache | Adapted |
| Persistence | `job`, `job_source_occurrence`, `job_match` (unique user and job), `job_discovery_run` | `job_match` keeps only the latest score, with no input fingerprint | `opportunity`, `opportunity_source_record`, `opportunity_match` with input fingerprint and facet snapshot, `opportunity_search_run` with checkpoints | Adapted |
| Feedback | `job_search_feedback` (helpful yes or no), engagement events | One boolean, no learning | Nine feedback kinds, append-only, reversible learned signals | Rebuilt |
| Recovery | `reap-stuck-runs.task.ts`, `redispatch-pending-runs.task.ts` | Run-level only | Leases, reapers, and resume from cursor for sync runs and search runs | Adapted |
| Cancellation | `services/discovery-cancellation.service.ts` | None | Run state transition plus Trigger.dev cancel; checkpoint stops a running search | Adapted |
| Schedules | `job-search-schedule.task.ts` with user-set times | Not budget-aware | Hourly scheduler for `ready` agents, 24-hour interval, weekly budget reservation | Adapted |
| Notifications, applications, automation | `applications`, `job-automation`, `mail` modules | Outside this slice | M4 and M5 | Not ported |

## Sources investigated but not integrated

| Source | Finding | Status |
|---|---|---|
| LinkedIn through Composio | The `linkedin` toolkit grants `openid`, `profile`, `email`, and `w_member_social` only ([ADR 0041](../decisions/0041-tool-connections-stage.md), verified 2026-12-11). LinkedIn's job APIs are partner-only ([provider capability matrix](../integrations/provider-capability-matrix.md), verified 2026-12-07). No Composio action searches LinkedIn jobs. Not rechecked in this session | Blocked: no compliant capability (DEC-100) |
| Gmail and Outlook job alerts | Reading mailbox content needs restricted scopes and a narrow import workflow. Email discoveries must stay private to the user ([source registry](source-registry-and-adapters.md#public-and-private-source-separation)). The `user_connector` provenance channel exists for them | Blocked on DEC-101 |
| Workable | Public job widget endpoints exist, but their terms were not reviewed in this session | Planned for DEC-040 review |
| HarvestAPI, Firecrawl, other paid search | Optional fallbacks with per-call cost; BR-010 places them after native sources and the index | Not integrated (DEC-042 Open) |
| Aggregator feeds listed above | Public, but redistribution and caching terms vary | Planned for DEC-040 review |

## Provider facts used

| Provider | Endpoint | Verified |
|---|---|---|
| Greenhouse Job Board API | `GET https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true`; only application submission needs a key | Documentation read 2026-12-15 (`developers.greenhouse.io/job-board.html`) |
| Lever Postings API | `GET https://api.lever.co/v0/postings/{site}?mode=json`, EU instance `api.eu.lever.co`; `country`, `workplaceType`, `salaryRange` documented | Documentation read 2026-12-15 (`github.com/lever/postings-api`) |
| Ashby Job Postings API | `GET https://api.ashbyhq.com/posting-api/job-board/{name}?includeCompensation=true`; `isListed`, `workplaceType`, structured addresses and compensation components | Documentation read 2026-12-15 (`developers.ashbyhq.com/docs/public-job-posting-api`) |

None of these documents grants permission to store or redistribute postings. That review is DEC-040, and production retrieval stays disabled until it is done.
