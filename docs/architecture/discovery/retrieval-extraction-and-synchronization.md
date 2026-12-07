# Retrieval, extraction, and synchronization

Status: **Established for M0.4**. Exact limits, schedules, freshness intervals, and library activation are **Open**.

## Cost-aware escalation

The Discovery planner checks policy, coverage, freshness, exact reusable artifacts, and the run's approved cost envelope before requesting work. Each stage must return a contract-satisfying result or a typed reason to escalate; a cheaper stage is not skipped merely because a later stage is more convenient.

```mermaid
flowchart TD
    P[Policy, source health, budget, freshness] --> R{Current source record or exact cache?}
    R -->|yes| V[Validate dependencies and freshness]
    V --> D[Commit/reuse source observations]
    R -->|no| H[Authorized native HTTP / ATS API or feed]
    H --> J{Structured response or JSON-LD?}
    J -->|yes| N[Schema-validate and normalize]
    J -->|no| C[Static HTML via Cheerio]
    C --> Q{Enough valid evidence?}
    Q -->|yes| N
    Q -->|no| CR[Bounded Crawlee traversal with static handlers]
    CR --> B{Coverage still insufficient?}
    B -->|no| N
    B -->|yes| PW[Playwright only for approved dynamic pages]
    PW --> AI{Deterministic extraction sufficient?}
    AI -->|yes| N
    AI -->|no, budget and policy permit| L[AI structured extraction from retained evidence]
    L --> N
    N --> O[Validate, provenance, deduplicate, index]
    O --> X{Public coverage still insufficient?}
    X -->|no| END[Persist checkpoint and finish]
    X -->|yes, approved fallback and budget permit| F[External search adapter]
    F --> N
```

The pipeline is a preference order, not a promise that every source needs every stage:

1. **Reuse:** validate a current source record, completed outcome, cursor, or exact public cache artifact against dependency versions and freshness.
2. **Native structured retrieval:** use the approved ATS API, feed, or bounded HTTP response. Parse JSON and validate the source-specific schema.
3. **JSON-LD:** inspect public structured data in the fetched document and validate its shape and supported vocabulary.
4. **Cheerio:** parse already-fetched static HTML with a versioned, source-specific selector/extraction definition.
5. **Crawlee:** use a bounded crawler for approved link discovery, pagination, and static fetch/parsing. Crawlee is orchestration for native crawl work, not permission to widen domains or an automatic escalation to browser rendering.
6. **Playwright:** render only when an approved source demonstrably requires client-side content and static retrieval cannot satisfy the contract. Browser workers use isolated contexts, bounded navigation, and no authenticated user session unless a separately approved source capability expressly requires it.
7. **AI extraction:** only after deterministic extraction fails to produce sufficient supported fields and the cost guard allows it. Input is limited to retained source evidence; output is schema-constrained, field-level evidence-linked, and untrusted until deterministic validation.
8. **External search provider:** only after native sources and current index coverage are measured insufficient and a specific fallback provider/capability is approved, enabled, and within budget. The provider cannot replace an available primary source or silently become the index of record.

Every escalation records the prior stage, reason code, evidence gap, policy and adapter versions, estimated and actual cost, and decision. Exhausted budget or an unresolved source policy stops the run with an explicit outcome; it does not skip to a more expensive route.

## Extraction and provenance contract

```text
ExtractedOpportunity.v1 {
  sourceRecordId
  sourceId
  canonicalUrl
  fields: {
    title, employer, description, employmentType, workplaceMode,
    location, compensation, postedAt, closesAt, applicationUrl,
    sourceStatus, remoteEligibility, workAuthorization
  }
  fieldEvidence[]: {
    fieldName
    sourceLocator
    excerptHash
    observedAt
    method: api | json-ld | selector | browser-dom | ai-assisted
    methodVersion
    validation: supported | absent | ambiguous | rejected
  }
  sourceUpdatedAt?
  observedAt
  responseHash
  extractionVersion
  skillVersion?
  modelConfigurationVersion?
  promptVersion?
}
```

Fields may remain absent or unknown. An extraction method cannot manufacture a value to complete a schema. AI proposals include evidence locators and exact supporting spans where available; unsupported proposals are rejected or marked ambiguous, never promoted to verified facts. Preserve the retrieval timestamp separately from source-provided timestamps. Source status, freshness, verification, and extraction confidence remain separate dimensions.

When AI extraction is required, invoke only an active, immutable extraction skill whose declared input/output schemas, capability, cost class, and escalation conditions are compatible with the source operation. Pin its skill, prompt, and model-configuration versions to the run. The deterministic validator owns acceptance; a model cannot choose the source, approve a merge, set freshness, or update canonical state.

Public knowledge chunks and summaries are derived only from source-backed GDE records. Store their source versions, locators, hashes, chunker/extractor versions, and dependency edges. GDE public embeddings and caches use the public namespace. Rebuilding or deleting a derivative cannot remove canonical observations.

## Worker boundaries

HTTP and static extraction workers receive a bounded source operation and registered URL scope, not user context. Crawlee traversal and Playwright rendering execute in background worker capacity governed by the same source lease, cost reservation, concurrency, and checkpoint contracts. They are not exposed as browser automation from the client.

```text
BrowserWorkerRequest.v1 {
  runId
  sourceId
  policyVersion
  adapterVersion
  allowedOriginAndPath
  url
  navigationBudget
  timeoutBudget
  outputSchemaVersion
}
```

The Playwright worker uses an isolated, short-lived context with no user cookies, saved credentials, cross-run storage, or private browser session. It may navigate only registered origins/paths; downloads, popups, and out-of-scope requests are blocked unless specifically approved by the source policy. It returns bounded DOM-derived evidence and locators, not executable page code or an unvalidated canonical record. Resource/time limits and actual usage are recorded before the worker is released. A browser failure or navigation outside the allowlist stops that work unit and is surfaced; the worker does not switch identity or evade an access control.

This is a logical worker contract using the established durable-work boundary, not authorization to provision a browser service or install Playwright/Crawlee.

## Incremental synchronization

```text
SourceSyncRun.v1 {
  runId
  sourceId
  operation
  sourcePolicyVersion
  adapterVersion
  inputCursor?
  outputCursor?
  observedWatermark?
  state: planned | running | checkpointed | completed | partial |
         paused | failed | cancelled
  workKey
  pageCount
  itemCount
  costReservationId
  startedAt
  completedAt?
}

SourceSyncCheckpoint.v1 {
  runId
  sequence
  cursor?
  sourceWatermark?
  acceptedSourceRecordIds[]
  responseHashes[]
  nextWorkDescriptor?
  committedAt
}
```

Sync is at-least-once and idempotent. Work keys include source, operation, adapter/policy versions, normalized cursor or bounded interval, and input hash; never tenant query or private data. A checkpoint advances only with accepted source observations and the outbox event in the owning transaction. Replays return committed outcomes. Concurrent workers claim a source operation lease and cannot advance the same cursor twice.

Use source-supported cursors, ETags, last-modified values, or stable listing keys when documented. These hints do not replace content hashes, freshness checks, or bounded reconciliation. A source without a trustworthy incremental cursor uses a configured bounded scan and reconciliation strategy; do not assume that disappearance from a partial response means a listing closed. Numeric scan windows and full-reconciliation cadence remain source-specific configuration.

Canonical opportunity versions are projections of source evidence. A change to an observation re-evaluates affected canonical facts and dependent public knowledge. Historical observations remain available under retention policy. State changes such as closed, removed, stale, or unverifiable are explicit and prevent Autopilot action as required by BR-014.

## Shared Opportunity Index contract

```text
SourceRecord.v1 {
  sourceRecordId
  sourceId
  sourceListingKey?
  canonicalUrl
  extractedFacts
  fieldEvidence[]
  observedAt
  sourceUpdatedAt?
  sourceStatus: open | closed | removed | unknown
  freshnessState: current | aging | stale | expired
  verificationState: verified | partial | unverified | unverifiable
  adapterVersion
  recordVersion
}

CanonicalOpportunity.v1 {
  opportunityId
  canonicalFacts
  sourceRecordReferences[]
  verificationState
  freshnessState
  retrievedAt
  version
}
```

Only the Opportunity Index owner writes these records. Its commands validate public provenance, apply versioned canonicalization, and publish committed facts:

```text
IngestSourceObservations(observations, policyVersion) -> IngestResult
CanonicalizeSourceRecords(sourceRecordIds, rulesVersion) -> CanonicalizationResult
RefreshOpportunityState(opportunityId, sourceEvidence) -> OpportunityStateResult
GetPublishedOpportunity(opportunityId) -> PublishedOpportunity.v1 | NotFound
SearchPublishedOpportunities(publicCriteria, cursor) -> PublishedOpportunityPage
```

Queries accept public, non-personal criteria only. A published result contains stable opportunity identity, normalized facts, source summaries, verification/freshness, retrieval time, and version; it excludes tenant/profile/target/query/match/activity fields. After commit, GDE may emit `OpportunityCanonicalized.v1` or `OpportunityStateChanged.v1` through the established outbox. PAR matches the public identifier and snapshots the observed version in its own private repository. GDE never subscribes to those private records or outcomes.

## Canonicalization and deduplication

Deduplication proceeds from strongest deterministic identity to weaker comparison:

1. Same source and stable source listing key.
2. Normalized canonical application URL or source-specific stable identifier.
3. Deterministic exact/normalized employer, title, and location attributes within declared time/status constraints.
4. Optional similarity-assisted candidate generation for review; similarity alone never merges records.

The Opportunity Index preserves every `SourceRecord` and links it to one active canonical opportunity. Merge/split decisions are versioned, reproducible, and reversible; ambiguous pairs remain distinct or are queued for review rather than silently conflated. A merge moves links and creates a new canonical version; it does not erase source evidence or prior explanations. Public deduplication inputs and metrics never include tenant behavior.

```text
CanonicalizeSources(sourceRecordIds, rulesVersion)
  -> CanonicalizationResult {
       canonicalOpportunityIds[]
       sourceLinks[]
       decisions[]: { rule, evidenceIds[], outcome }
       ambiguousPairs[]
       canonicalVersion
     }
```

## Invariants

1. Every stored public field is traceable to a versioned source observation or is explicitly unknown.
2. A stale dependency, expired freshness, or policy-version mismatch blocks reuse at read time even if invalidation is delayed.
3. No stage exceeds its page, byte, time, concurrency, retry, token, or monetary reservation.
4. Duplicate and interrupted work cannot create duplicate active source observations for one logical work key.
5. Similarity proposes dedupe candidates; deterministic evidence or reviewed decisions establish a merge.
6. Unknown or ambiguous status never becomes open/current by default.
