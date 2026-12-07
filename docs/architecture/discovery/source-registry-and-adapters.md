# Source registry and adapters

Status: **Established for M0.4**. Exact source catalog and per-source permissions are **Open**.

## Ownership and boundary

The GDE Discovery module owns public source registration, source plans, retrieval attempts, source records, provenance, freshness, and public coverage assessment. The Opportunity Index owns canonical public opportunities. Both are GDE modules and communicate through their public contracts. The PAR may read published opportunities; it cannot register sources, change source policy, or write source observations.

Every connector is a Scout-owned, capability-specific adapter. Prefer a source's documented public ATS interface or feed over page crawling when available. Public availability alone does not establish permission to retrieve, store, republish, or refresh data. Source review and enablement are explicit and operation-specific. No generic LinkedIn capability is implied.

## Registry contract

```text
SourceRegistration.v1 {
  sourceId
  sourceKind: public-ats | public-board | public-site | approved-search-fallback
  ownerModule: GDE
  adapterKey
  adapterVersion
  allowedOrigins[]
  allowedPathRules[]
  allowedOperations[]
  accessMode: documented-api | public-feed | public-http | browser
  review: not-reviewed | pending | approved | rejected | expired
  policyVersion
  termsReviewedAt?
  robotsReviewedAt?
  retentionPolicyVersion
  dataUseConstraints[]
  ratePolicyId
  freshnessPolicyId
  responseContractVersion
  health: healthy | degraded | paused | circuit-open
  enabled
  nextReviewAt?
}
```

Only an approved, enabled, non-expired registration can be scheduled. An adapter may access only its registered origins, paths, and operations. A changed policy, endpoint, terms, robots directive, response contract, or review expiry pauses the affected operation until re-evaluated. Robots directives inform crawler behavior but do not replace legal and contractual review.

Registry commands return a stable registration projection and audit reference. Registry queries expose operational status, not credentials or tenant activity:

```text
RegisterOrReviseSource(command) -> SourceRegistration | SourceRejected
ApproveSourceOperation(sourceId, operation, reviewEvidence) -> SourceRegistration | SourceRejected
PauseSource(sourceId, reasonCode) -> SourceRegistration
GetSourcePlan(criteria, policyVersion) -> PublicSourcePlan
GetSourceHealth(sourceId) -> SourceHealthProjection
```

Review evidence is stored as a protected reference and version, not copied into logs. User input cannot mark a source approved. An approval does not grant a connected-account scope or authorize an external side effect.

## Adapter contract

```text
SourceAdapter {
  capability: sourceId + operation
  retrieve(request, checkpoint) -> SourcePage | SourceFailure
  normalize(response) -> SourceObservation[] | ExtractionFailure
  reconcile(cursor, sourceVersion) -> ReconciliationResult
}

SourceObservation {
  sourceRecordId
  sourceId
  sourceListingKey?
  canonicalUrl
  observedAt
  sourceUpdatedAt?
  sourceVersion?
  responseHash
  fieldEvidence[]
  retrievalMethod
  adapterVersion
}
```

Each adapter declares request, response, pagination, cursor, timeout, retry, rate-limit, provenance, freshness, and reconciliation semantics. It returns normalized Scout outcomes (`success`, `partial`, `rate-limited`, `retryable`, `unavailable`, `policy-blocked`, `schema-drift`, `ambiguous`, `terminal`) rather than vendor types or unclassified exceptions. A provider response is evidence, not a committed opportunity; validation and the owning command decide what becomes active.

Public ATS adapters are isolated by platform and version. They handle their documented pagination, fields, status semantics, and rate headers; they do not infer missing fields or treat all ATSs as one interchangeable schema. Unsupported response versions pause or quarantine the affected records and trigger review.

## Public and private source separation

Shared GDE ingestion accepts only public, non-personal source evidence. A public opportunity record contains no tenant, user, agent, profile, target, private query, email, match, view, feedback, or action association.

Private email discoveries are owned by PAR. They require a user-authorized email capability and retain tenant scope, message provenance, and sensitivity in private repositories. Email content, extracted opportunities, embeddings, cache entries, and processing metrics never enter GDE or shared public knowledge. A separate public source may independently verify an opportunity for GDE; the private email remains private and is not the public record's provenance.

User-supplied URLs follow the same classification: publicly verifiable records may be independently ingested by GDE without user association; otherwise the material remains private to PAR.

## Invariants

1. No retrieval runs unless its source, operation, policy version, and cost envelope are approved and enabled.
2. An adapter cannot broaden origins, access mode, retention, or operations from request data.
3. Every source observation is immutable evidence with source and retrieval provenance; corrections create new observations or state transitions.
4. Source health and public coverage contain no tenant-specific queries or activity.
5. Private email evidence and all derivatives remain tenant-scoped and inaccessible to GDE.
6. Disabling a source stops new retrieval; already stored public facts retain provenance and are marked according to freshness and source state.
7. Source authorization never grants user-action authority; Discovery cannot perform external side effects.
