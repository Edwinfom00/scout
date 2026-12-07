# Architecture acceptance criteria

Status: **Established through M0.10**.

These criteria constrain later implementation. They supplement, and do not replace, the [M0.1 product acceptance criteria](../product/acceptance-criteria.md).

## Boundaries and dependencies

- **ARC-001:** Every application file is attributable to one delivery adapter, application use case, domain module, declared port, or provider/infrastructure adapter.
- **ARC-002:** Automated dependency checks show no domain import of framework, ORM, Trigger.dev, model, or vendor SDK types.
- **ARC-003:** No module imports another module's internals or directly reads or writes its owned tables.
- **ARC-004:** The GDE has no dependency on a PAR module and no global contract includes tenant, profile, match, action, or learning data.
- **ARC-005:** An end-to-end architecture test can publish a global opportunity and create two independent tenant-private matches without either tenant observing the other's state.

## Identity, tenancy, and data

- **ARC-010:** Closing a session, changing an authentication provider, retrying a job, or changing a model does not change the personal agent ID.
- **ARC-011:** Every private repository requires trusted tenant context and includes tenant scope in reads, writes, uniqueness, and cache keys.
- **ARC-012:** Cross-tenant read, write, event, export, deletion, job-payload, and realtime-subscription tests are denied without revealing whether the target exists.
- **ARC-013:** Database constraints reject orphaned or tenant-mismatched private child records.
- **ARC-014:** Only an owning module writes its tables, and every schema change is migration-backed and ownership-reviewed.
- **ARC-015:** Approved/executed policies, consents, skills, templates, CV selections, and action payloads retain immutable version or content-hash evidence.

## Authority and deterministic services

- **ARC-020:** The same stored inputs, versions, configuration, and clock value produce the same readiness, authority, budget, idempotency, and state-transition decisions.
- **ARC-021:** Model output alone cannot modify verified facts, policy, consent, mode, budget, capability status, or execution state.
- **ARC-022:** Discovery is structurally unable to obtain an external-action grant; Copilot grants bind to approved final target and content; Autopilot grants bind to approved action class and current authority.
- **ARC-023:** Every external-action adapter rejects a missing, expired, mismatched, revoked, or already-consumed execution grant.
- **ARC-024:** A policy, consent, mode, connection, budget, capability, or kill-switch change blocks new effects and pauses affected running work at a safe checkpoint.
- **ARC-025:** Configuration that depends on an unresolved product decision fails closed instead of selecting a default silently.

## Events, durable work, and realtime

- **ARC-030:** A state change and its outbox event commit atomically; a duplicate event delivery produces no duplicate domain change.
- **ARC-031:** A durable task survives client closure and worker interruption, then resumes from its last accepted checkpoint.
- **ARC-032:** A retry after an ambiguous provider response reconciles by idempotency key or pauses; it never blindly repeats the side effect.
- **ARC-033:** Concurrent workers cannot exceed one action-history claim or spend the same budget reservation twice.
- **ARC-034:** Trigger.dev history can be lost without losing Scout's durable execution status, checkpoints, action history, or budget accounting.
- **ARC-035:** Realtime disconnect and replay do not affect execution; reconnect by cursor or durable reload reaches the current projection without cross-tenant leakage.
- **ARC-036:** Partial, failed, blocked, unknown, and cancelled executions cannot be presented as completed.

## Providers and deployment

- **ARC-040:** Every provider operation maps through a capability-specific port and returns a normalized outcome without exposing vendor types to domain code.
- **ARC-041:** Provider contract tests cover timeout, rate limit, schema drift, duplicate request, revocation, partial response, and ambiguous completion.
- **ARC-042:** No LinkedIn capability is callable without its own accepted verification record and enabled capability registration.
- **ARC-043:** Removing Daytona, an external search adapter, or LinkedIn configuration leaves the confirmed MVP architecture operable.
- **ARC-044:** Database unavailability prevents new external side effects; provider unavailability never bypasses policy, consent, evidence, or cost controls.
- **ARC-045:** Application and worker deployments use compatible schema, event, skill, and checkpoint versions during rollout.

## Security, privacy, and audit

- **ARC-050:** Connector credentials and runtime secrets never appear in client payloads, model prompts, domain events, realtime messages, or normal logs.
- **ARC-051:** Every external action is traceable by correlation ID to actor, agent, tenant, mode, policy, consent, skill, capability, target, idempotency record, outcome, time use, and cost class.
- **ARC-052:** Export and deletion aggregate tenant-owned data through module contracts; deletion first revokes authority and does not remove unrelated global facts.
- **ARC-053:** Audit payload minimization and redaction preserve required integrity without using immutable logs as unrestricted personal-data storage.
- **ARC-054:** Operator controls can disable autonomous execution or one provider/capability without deployment, while already completed effects remain visible.

## M0.2 documentation completion

- **ARC-060:** The architecture map links system boundaries, modules, data ownership, messaging/execution, providers/deployment, conventions, decisions, and these criteria.
- **ARC-061:** Significant choices are recorded as accepted ADRs with context, consequences, alternatives, and verification.
- **ARC-062:** Established, Proposed, and Open statements are distinguishable and do not contradict M0.1 product sources.
- **ARC-063:** M0.2 adds no application code, dependency manifest, provider setup, database object, deployment file, or infrastructure initialization.

## M0.3 persistent intelligence

### Memory and isolation

- **ARC-070:** Semantic, episodic, procedural, decision, knowledge, and working memory have explicit schemas, ownership, lifecycle, provenance, and audience rules.
- **ARC-071:** Public intelligence and global procedural definitions contain no tenant-derived inputs, references, aggregates, embeddings, cache entries, dependency edges, checkpoints, or metrics labels.
- **ARC-072:** Private repositories, full-text queries, and pgvector queries apply trusted tenant scope before candidate selection; cross-tenant and private-to-public retrieval tests return no candidates.
- **ARC-073:** Deleting every embedding and cache entry leaves canonical memory intact and permits a version-correct rebuild from Neon records.
- **ARC-074:** Every fact, inference, summary, decision, and rendered context item exposes audience-safe provenance and keeps verification, confidence, and freshness distinct.
- **ARC-075:** A correction supersedes rather than rewrites history, affects future retrieval, matching, drafting, and learning, and does not alter the recorded basis of completed actions.
- **ARC-076:** A deletion blocks retrieval immediately and eventually removes all private payloads, chunks, embeddings, caches, contexts, consolidations, and pending working state allowed by the accepted retention policy.

### Cache, processing, and retrieval

- **ARC-080:** An expensive-operation trace proves the ordered reuse-first checks and records why each earlier level missed before new inference or provider work begins.
- **ARC-081:** A stale dependency, delayed invalidation event, freshness transition, or version mismatch prevents a cache or compiled-context hit at read time.
- **ARC-082:** Duplicate and interrupted incremental processing produces one active result per logical work key and resumes from the last committed compatible checkpoint.
- **ARC-083:** The same authorized candidates, versions, configuration, clock, tokenizer, and budget produce the same ordered Context Manifest and content hash.
- **ARC-084:** Model requests reserve output, system/safety, and tool-protocol capacity; measured input never exceeds the versioned hard token budget.
- **ARC-085:** Mandatory evidence that cannot fit returns a stable budget failure or checkpointed split; it is never silently dropped or replaced by lower-authority memory.
- **ARC-086:** pgvector unavailability cannot corrupt canonical memory, widen retrieval scope, or cause an unlabelled loss of required evidence.

### Learning, skills, and recovery

- **ARC-090:** Explicit corrections, preferences, feedback, interactions, and outcomes remain distinguishable; outcome learning creates a proposal and cannot silently become verified fact.
- **ARC-091:** Learning and skill acquisition cannot change consent, policy, scope, mode, budget, capability status, or execution grants.
- **ARC-092:** Every executable skill is immutable, active, evaluation-backed, capability-registered, and version-pinned; incompatible versions cannot reinterpret old checkpoints.
- **ARC-093:** A tenant execution trace cannot create or modify a shared platform skill or public intelligence artifact without a separate non-personal release process.
- **ARC-094:** Worker interruption before commit, after commit, and after acknowledgement is tested; recovery neither loses an accepted output nor creates a duplicate active outcome.
- **ARC-095:** Reuse, token avoidance, incremental ratio, recompute amplification, invalidation lag, provenance, stale reuse, deletion influence, recovery, consolidation, and skill reuse/regression indicators have reproducible numerator and denominator definitions.
- **ARC-096:** M0.3 adds no application code, dependency manifest, pgvector extension, schema, migration, database, job, provider setup, deployment file, cache service, vector service, or infrastructure initialization.

## M0.4 discovery infrastructure

### Source registry and public data

- **ARC-100:** Every retrieval is traceable to an approved, enabled source operation, policy version, adapter version, bounded request, and cost reservation.
- **ARC-101:** The source registry can pause an operation on review expiry, policy change, schema drift, health failure, or operator action; disabled/unapproved sources cannot be scheduled.
- **ARC-102:** Public ATS adapters validate source-specific contracts, pagination, status, and rate semantics; unsupported schema versions are quarantined rather than guessed.
- **ARC-103:** Each accepted field links to source evidence, locator/hash, observed time, extraction method/version, and source-record version; absent or ambiguous facts remain explicit.
- **ARC-104:** Tests prove that GDE records, public knowledge, cache entries, embeddings, checkpoints, metrics, and fallback requests contain no tenant profile, target, private query, email, match, feedback, or action data.
- **ARC-105:** Private email discovery requires its own authorized PAR path and cannot write to or derive shared GDE intelligence.

### Escalation, synchronization, and cost

- **ARC-110:** An execution trace demonstrates reuse-first ordered escalation across structured HTTP/JSON-LD, static HTML parsing, bounded crawling, approved browser rendering, validated AI extraction, and approved external search fallback; each escalation records an evidence gap and decision. Library bindings for the parsing, crawling, and rendering stages (Cheerio, Crawlee, Playwright) are **Proposed** in [ADR 0013](decisions/0013-discovery-retrieval-stage-bindings.md).
- **ARC-111:** Budget, compliance, rate, page/byte/time/concurrency, and source-scope gates run before every corresponding network, browser, model, or fallback call; missing configuration fails closed.
- **ARC-112:** Source sync survives duplicate delivery and interruption using logical work keys, leases, durable checkpoints, and at-least-once idempotency; cursor advancement commits with accepted observations.
- **ARC-113:** A partial or failed scan cannot mark missing listings removed; only an authorized complete reconciliation may establish removal.
- **ARC-114:** Every external request and model/browser unit is reconciled to a reservation and actual receipt; budget overrun and unaccounted calls are zero.
- **ARC-115:** Cost, extraction yield, freshness coverage, dedupe correction rate, escalation share, and fallback share are reproducibly computed by fixed source/task class without tenant or private-content metric dimensions.
- **ARC-116:** Rate limiting, policy denial, CAPTCHA/access control, and provider failure never cause identity rotation, prohibited retry, or an unapproved alternate-source bypass.

### Deduplication, geography, and matching

- **ARC-120:** Multiple source observations can link to one canonical opportunity while retaining all source records, provenance, and reversible versioned merge/split decisions.
- **ARC-121:** Similarity alone cannot merge listings or establish canonical facts; ambiguous pairs remain separate or require review.
- **ARC-122:** MapLibre geometry is validated server-side; matching applies country/city/radius, exclusions, remote eligibility, and explicit work-authorization evidence deterministically.
- **ARC-123:** Unknown remote country, sponsorship, work authorization, location, or required eligibility is never silently treated as a match; known incompatibility fails the relevant hard condition.
- **ARC-124:** PostgreSQL full-text and structured filters produce explainable candidates before optional pgvector reranking; vectors are derived, scope-filtered before candidate selection, and cannot override hard eligibility.
- **ARC-125:** A private recommendation records the exact opportunity, profile/target, source, freshness, rules, and ranking versions and cannot be read by GDE or another tenant.
- **ARC-126:** When pgvector is unavailable, canonical facts and lexical/structured matching remain correct; degraded ranking is reported, not silently represented as full semantic matching.

### M0.4 documentation-only gate

- **ARC-130:** The discovery documentation map links the source registry, extraction/synchronization, geography/matching, and compliance/cost/recovery contracts.
- **ARC-131:** Open source catalogs, legal approvals, monetary/token/rate/freshness thresholds, geocoding provider, and spatial-extension choices are not silently selected.
- **ARC-132:** M0.4 adds no application code, dependency manifest, installed package, source/provider account, browser worker, schema, migration, database object/extension, job, deployment file, or infrastructure initialization.

## M0.5 agent runtime

### Identity, missions, and state

- **ARC-140:** Closing or expiring an authentication/agent session does not change `agent_id`, cancel durable work, or grant authority; an explicit command is required to pause or cancel.
- **ARC-141:** Permanent, one-time, and event-driven missions have immutable versions, validated trigger contracts, deterministic occurrence keys, and no authority before current gates pass.
- **ARC-142:** Duplicate, delayed, and lost scheduler/event wake-ups recover from Scout state and produce at most one logical occurrence per mission trigger key.
- **ARC-143:** Agent, mission, occurrence, execution, and step state transitions reject illegal predecessors, stale versions, and stale fencing tokens; terminal executions cannot be resumed in place.
- **ARC-144:** Pausing/retiring a mission stops future occurrences and safely handles existing runs without erasing accepted side effects.

### Planning, skills, and provider tools

- **ARC-150:** A trace proves exact-result/dependency-validated reuse and canonical-memory checks occur before incremental work, retrieval expansion, or new inference.
- **ARC-151:** Plans are finite typed step graphs; deterministic skills are preferred, and model output cannot add a capability, bypass a gate, or create unbounded work.
- **ARC-152:** Every inference request references a versioned Context Manifest with tenant-safe provenance, dependency/freshness checks, and a hard reserved token budget; no prompt exceeds the configured bound.
- **ARC-153:** Every execution pins immutable compatible skill versions and checkpoint schemas; incompatible versions pause rather than reinterpret prior state.
- **ARC-154:** The Tool Registry returns only the exact verified, healthy, consented, policy-allowed capability subset for a step and normalizes adapter outcomes without vendor types in domain contracts.
- **ARC-155:** Every side-effect adapter rejects absent, expired, mismatched, revoked, or consumed grants and reconciles ambiguous results instead of blindly resubmitting.

### Authority, resources, and recovery

- **ARC-160:** Discovery cannot obtain an external-action grant; Copilot requires approval bound to exact target and content; Autopilot requires current approved action-class authority.
- **ARC-161:** Every new unit, resume, retry, and external side effect rechecks current mode, policy, consent, capability, freshness, cancellation, budget, and resource envelope.
- **ARC-162:** Concurrent mission/step claims use atomic reservations and fencing so duplicate workers cannot commit twice, exceed configured concurrency, or spend a budget reservation more than once.
- **ARC-163:** The five-hour weekly autonomous ceiling cannot be exceeded under concurrent reservations; unresolved reset and active/waiting accounting rules are not silently assumed.
- **ARC-164:** Missing internal token, cost, retry, rate, runtime, or concurrency configuration fails closed before the affected operation; receipts reconcile to reservations.
- **ARC-165:** Cancellation stops future dispatch immediately, reconciles in-flight effects, and preserves a truthful completed/partial/cancelled outcome.
- **ARC-166:** Worker interruption before and after checkpoint commit resumes from the latest compatible accepted output; Trigger.dev history loss does not lose mission, execution, budget, or action truth.
- **ARC-167:** SSE disconnect, replay, and polling fallback converge on the current tenant-scoped durable projection and never affect authority or execution.
- **ARC-168:** Human intervention is an authenticated typed command bound to current versions; material target/content/policy/consent changes invalidate stale approval.
- **ARC-169:** Optional Daytona absence leaves the baseline runtime operational; workspace access, if later enabled, cannot widen authority or bypass durable execution.

### M0.5 documentation-only gate

- **ARC-170:** Architecture and decision maps link the agent runtime contract, decision record, and implementation acceptance criteria.
- **ARC-171:** Proposed mission-priority order, weekly reset/accounting semantics, numeric resource limits, and Daytona activation/isolation are visibly unresolved until accepted.
- **ARC-172:** M0.5 adds no application code, dependency manifest, installed package, database schema/migration/object, scheduled job, provider account, workspace, deployment file, or infrastructure initialization.

## M0.6 trust and security

Detailed M0.6 security criteria are maintained in [Trust and Security acceptance criteria](trust-security/acceptance-criteria.md). The principal architecture gates are:

- **ARC-180:** All authorization decisions are deterministic and centralized; missing or unavailable inputs fail closed, and no UI/model/worker/provider adapter can create or widen authority.
- **ARC-181:** Agreement acceptance, policy approval, privacy acknowledgement, AI processing consent (M0.10), connector scopes, action-class consent, and one-action human approval remain separately versioned and revocable.
- **ARC-182:** The onboarding service denies operational access until each required gate is proven from trusted server state; limited onboarding access cannot execute operational work.
- **ARC-183:** A grant and approval bind to exact tenant, operation, recipient/target, final content or payload hash, policy/consent/capability versions, idempotency claim, and expiry; any mismatch denies execution.
- **ARC-184:** Revocation and kill-switch changes deny new work synchronously, invalidate unused grants, stop queued work, and safely reconcile in-flight operations without blind replay.
- **ARC-185:** Adversarial external content cannot change permissions, expose credentials, or bypass adapter enforcement; models have no authority to alter facts, policy, consent, mode, budget, or execution state.
- **ARC-186:** UploadThing artifact access is verified private and tenant-authorized; OAuth credentials are confined to an accepted provider-backed secret boundary and never exposed to clients, models, events, or normal logs.
- **ARC-187:** Recipient verification, claim provenance, exact-content approval, and idempotent submission are enforced immediately before every external effect.
- **ARC-188:** Memory and account deletion revoke authority first and account for canonical records, artifacts, derivatives, caches, embeddings, provider copies, backups, and truthful unresolved exceptions.
- **ARC-189:** Incident recovery cannot restore revoked authority, deleted data for new use, consumed grants, or already spent budget as active.
- **ARC-190:** M0.6 adds documentation only; no application code, dependency manifest, package, database object, provider account, job, deployment, or infrastructure is initialized.

## M0.7 economics and resource management

Detailed M0.7 criteria are maintained in [Economics acceptance criteria](economics/acceptance-criteria.md). The principal architecture gates are:

- **ARC-200:** Charged autonomous time per tenant and quota period cannot exceed 18,000 seconds under concurrency, retries, credits, or entitlement changes; unused time never carries over or transfers.
- **ARC-201:** Every expensive unit holds all applicable dimensions before it starts, including worst-case in-flight duration and maximum model output; overrun count is zero.
- **ARC-202:** The append-only, idempotent usage ledger is the only balance source; metrics and provider consoles cannot admit or deny work.
- **ARC-203:** Every unit has exactly one cost scope before execution; shared ledgers hold no tenant identity and shared work is never charged to a user.
- **ARC-204:** Tenant envelopes, partitioned provider budgets, and the global spending cap fail closed when unconfigured and drive deterministic, audited degradation levels.
- **ARC-205:** No degradation or exhaustion path blocks pause, cancel, revoke, kill switch, consent changes, deletion, own-data viewing, audit, or export, or lowers evidence quality.
- **ARC-206:** Exhaustion suspends at a committed checkpoint and resumes only through full re-admission and recovery.
- **ARC-207:** Entitlements are a closed, versioned, deny-by-default policy input that cannot exceed product ceilings or grant authority; billing remains disabled.
- **ARC-208:** M0.7 adds documentation only; no application code, dependency manifest, package, database object, provider or payment account, job, deployment, or infrastructure is initialized.

## M0.8 integrations

Detailed M0.8 criteria are maintained in [Integration acceptance criteria](integrations/acceptance-criteria.md). The principal architecture gates are:

- **ARC-210:** Every provider operation is reached through a Scout capability key and an enabled binding with an accepted, unexpired verification record; catalogs and model proposals cannot add capabilities.
- **ARC-211:** Provider-wide health, circuits, and app-level rate state hold no tenant identity; tenant connection state, subscriptions, and cursors are PAR-owned.
- **ARC-212:** OAuth callbacks, broker redirects, and webhook payloads never determine tenant identity or authority; broker account ownership is verified before every call.
- **ARC-213:** Credentials, broker keys, signing secrets, and signed URLs never leave their holder or Scout's server-side adapters.
- **ARC-214:** Webhooks are acknowledged only after a committed, deduplicated inbox receipt and are processed as cursor hints after current authority checks.
- **ARC-215:** Provider selection is deterministic and native-first; free tiers are budgeted; fallbacks preserve side-effect class, disclosure, and evidence quality; identity-bound actions have none.
- **ARC-216:** External actions without provable idempotency or reconciliation report ambiguity as `unknown` and never resend automatically.
- **ARC-217:** LinkedIn, mailbox reading, Daytona, uploads without private storage, and tenant-private inference before data-processing acceptance are unresolvable.
- **ARC-218:** M0.8 adds documentation only; no application code, dependency manifest, package, provider account, OAuth client, webhook, database object, job, deployment, or infrastructure is initialized.

## M0.10 agent identity and experience

Detailed M0.10 criteria are maintained in [agent experience acceptance criteria](agent-experience/acceptance-criteria.md). The principal architecture gates are:

- **ARC-220:** Persona edits, resets, and model changes leave `agent_id`, missions, memory, policy, consent, and budget unchanged.
- **ARC-221:** No policy, readiness, budget, ranking, recommendation-selection, notification-scheduling, or escalation service has a persona input; metamorphic tests across all presets yield identical decisions.
- **ARC-222:** Persona fields are closed-catalog values or validated data and never occupy an instruction position in a model request.
- **ARC-223:** Readiness requires owner-committed proof of every onboarding gate, including AI processing consent and persona confirmation; the activation sequence follows the committed transition.
- **ARC-224:** Tenant-private inference is denied without current AI processing consent and accepted provider data eligibility.
- **ARC-225:** Conversation-originated writes are typed proposals confirmed by a control bound to proposal ID and hash; free text never approves, elevates mode, or broadens consent.
- **ARC-226:** Continuity, briefings, presence, and notifications derive from committed durable projections and survive SSE loss by cursor replay or reload.
- **ARC-227:** Proactive recommendations and notifications are deduplicated by key; missing frequency or channel configuration disables delivery rather than defaulting to unlimited.
- **ARC-228:** Presence, notification, and conversation streams pass cross-tenant subscription and replay denial tests.
- **ARC-229:** M0.10 adds documentation only; no application code, dependency manifest, package, provider account, notification provider, tile source, database object, job, deployment, or infrastructure is initialized.
