# Memory model and isolation

Status: **Established for M0.3**.

## Ownership boundary

Intelligence is classified before persistence or retrieval.

| Scope | Owner | Allowed content | Forbidden content |
|---|---|---|---|
| Public | GDE | Public source observations, canonical opportunity facts, non-personal source reliability, reusable platform knowledge | Tenant IDs, profiles, queries, views, matches, feedback, outcomes, decisions, drafts, actions, private prompts, or aggregates derived from them |
| Public procedural | Skills | Immutable Scout-released skill definitions, compatibility, and public evaluation evidence | Tenant traces, private parameters, feedback, outcomes, candidates, or derived aggregates |
| Private | PAR Intelligence or Skills owner | User evidence, preferences, feedback, episodes, outcomes, decisions, inferences, working state, private knowledge, and tenant adaptations | Another tenant's data or credentials; authority represented as learned memory |

A private record may reference a public record and the exact public version observed. A public record may never reference a private record. Public-source ingestion initiated by a user is public only after the GDE independently proves a public basis, removes user association, and records public provenance. Otherwise it remains private.

GDE public, Skills public-procedural, and PAR private repositories are owner-specific. Private tables, embeddings, cache entries, dependency edges, processing runs, and checkpoints are structurally distinct from both non-personal forms. An optional `tenant_id` on a shared table is not sufficient separation.

## Memory taxonomy

| Kind | Purpose | Typical public content | Typical private content | Lifecycle |
|---|---|---|---|---|
| Semantic | Normalized propositions used for reasoning | Canonical employer, role, location, and opportunity facts | Verified profile facts, declared preferences, and reversible inferences | Versioned; contradictions are explicit |
| Episodic | What happened at a time | Public source observation and refresh history only | Interactions, feedback, execution outcomes, edits, and user-visible events | Append-only; may be consolidated, never silently rewritten |
| Procedural | How a bounded operation is performed | Skills-owned Scout releases and GDE processing recipes | Tenant parameters and private skill candidates | Immutable version; explicit validation and activation |
| Decision | Why one alternative was selected | Canonicalization or source-selection decisions with public inputs | Match, drafting, escalation, and execution decisions | Immutable decision record with alternatives and evidence |
| Knowledge | Retrievable evidence-bearing material | Public source documents, chunks, and derived summaries | CV/profile evidence, private documents, approved templates, and summaries | Source-version bound; chunks and embeddings are derived |
| Working | Bounded state needed to continue current work | GDE ingestion scratch state without personal inputs | Execution scratch state, retrieval plan, tool result, and partial artifact | Durable until terminal processing and consolidation or expiry |

Working memory is not an unbounded conversation log. Material state needed after interruption is checkpointed. Transient model reasoning is neither required nor stored; Scout stores validated inputs, outputs, decisions, and evidence sufficient to explain and resume work.

## Logical data model

Names are architectural concepts, not authorization to create tables.

```text
MemoryRecord {
  memoryId
  scope: public | private
  tenantId?: required only for private
  agentId?: required for agent-private memory
  kind: semantic | episodic | procedural | decision | knowledge | working
  subjectType
  subjectId
  assertionOrArtifactType
  payloadReference
  contentHash
  version
  state: proposed | active | superseded | retracted | deleted
  sensitivity
  provenanceSetId
  confidenceAssessmentId?
  freshnessPolicyId?
  observedAt
  validFrom
  validUntil?
  lastUsedAt?
  createdBy
  supersedesMemoryId?
}
```

Type-specific records retain semantics that do not belong in a generic payload. Procedural memory uses the `SkillVersion` model in [learning, skills, and consolidation](learning-skills-and-consolidation.md); the other forms use owner-specific extensions:

```text
SemanticAssertion {
  memoryId
  subjectReference
  predicate
  normalizedObject
  assertionClass: verified-fact | user-assertion | preference | inference
  contradictionGroupId?
}

Episode {
  memoryId
  eventType
  occurredAt
  actorKind
  objectReferences[]
  outcomeReference?
}

DecisionMemory {
  memoryId
  decisionType
  alternatives[]
  selectedAlternative
  evidenceReferences[]
  governingVersionReferences[]
  reasonCodes[]
  explanationSummary
  decidedAt
}

WorkingMemory {
  memoryId
  executionId?
  stepId?
  stateSchemaVersion
  dependencySnapshotHash
  acceptedArtifactReferences[]
  pendingWorkDescriptor
  nextSafeAction
  expiresAt?
}
```

`explanationSummary` contains inspectable decision factors and stable reason codes, not hidden model reasoning. Knowledge and retrieval derivatives use these records:

```text
ProvenanceEvidence {
  evidenceId
  scope
  tenantId?
  sourceKind: user-confirmation | artifact | provider | public-source | execution | model-proposal
  sourceReference
  sourceVersion
  sourceContentHash
  observedAt
  extractionMethodVersion?
  quotationOrLocator?
}

ConfidenceAssessment {
  methodVersion
  score: integer 0..10000
  band: low | medium | high | verified
  evidenceCount
  contradictionState
  assessedAt
}

FreshnessAssessment {
  policyVersion
  purpose
  asOf
  observedAt
  validUntil?
  state: current | aging | stale | expired
}

KnowledgeChunk {
  chunkId
  scope
  tenantId?
  sourceMemoryId
  sourceVersion
  ordinal
  textHash
  locator
  chunkerVersion
}

EmbeddingIndexEntry {
  embeddingId
  scope
  tenantId?
  targetType
  targetId
  targetVersion
  textHash
  embeddingModelVersion
  vector
  createdAt
}
```

Public and private instances of these concepts use different owner repositories and physical tables. Private child keys include `tenant_id`, and parent-child constraints prove the same tenant. Embeddings contain no canonical text and can be deleted and rebuilt.

## Provenance, confidence, and freshness

- Every active fact, inference, summary, decision, and context item links to at least one provenance record. A model is a transformation method, not evidence by itself.
- `verified` is reserved for explicit user confirmation or evidence validated under a declared rule. Confidence does not convert an inference into a verified fact.
- User assertions, source assertions, and Scout inferences remain distinguishable even when their text agrees.
- Contradictory evidence is preserved in a contradiction group. Retrieval does not average incompatible claims into a synthetic fact.
- Confidence and freshness are separate. Confidence describes evidential support; freshness describes whether the supporting observation is recent enough for its use.
- Freshness is evaluated by a versioned policy using source class, observation time, valid-until value, current time, and intended use. External action may require stricter freshness than ranking or display.
- Last use is operational metadata. Frequent use does not increase truth or confidence.

## Correction and deletion

Correction is an owner command, not an in-place edit:

1. Validate tenant, target, correction kind, and evidence or explicit user assertion.
2. Create a new version that links to the corrected record.
3. Mark the prior record superseded or retracted without erasing historical execution evidence.
4. Emit a scoped change event and invalidate dependent inferences, summaries, embeddings, cache entries, contexts, decisions awaiting action, and working checkpoints.
5. Recompute only affected projections. Completed external effects remain in minimized audit history and are never rewritten as if the correction existed earlier.

An explicit user correction outranks an inference. Verified external evidence is not overwritten by preference or inference; disagreement is represented and presented for resolution.

Deletion first revokes future influence. The owner marks the target unavailable, blocks retrieval, cancels affected processing, and records a minimal deletion tombstone before asynchronous physical cleanup. Cleanup removes payload, chunks, embeddings, cache entries, compiled contexts, consolidated derivatives, and private references according to the accepted retention policy. Tombstones retain only non-sensitive identifiers or hashes required to prevent resurrection and prove completion.

Deleting private intelligence never deletes an independently public fact. When a purported public record has no provenance other than private user input, the GDE must reassess and remove it from public publication if no independent public basis exists.

## Public contracts

```text
RecordMemory(command, tenantContext?) -> MemoryVersion | MemoryRejected
CorrectMemory(command, tenantContext) -> CorrectionResult
DeleteMemory(command, tenantContext) -> DeletionWorkflow
GetMemory(query, audienceContext) -> AuthorizedMemoryProjection
ResolveContradictions(query, audienceContext) -> ContradictionProjection
GetProvenance(memoryVersion, audienceContext) -> ProvenanceProjection
```

GDE variants accept only public inputs. PAR variants require trusted `TenantContext`. Queries expose audience-safe projections, never ORM rows, raw embeddings, or inaccessible provenance payloads.

## Invariants

1. Every memory version has exactly one scope; private memory has exactly one tenant.
2. No public record, dependency, cache entry, embedding, checkpoint, or metric dimension is derived from or points to private content.
3. A private retrieval is scoped before candidate selection, not filtered after vector search.
4. Canonical memory is reconstructable without embeddings or cache entries.
5. Every included inference remains distinguishable from fact, preference, feedback, and outcome.
6. Correction and deletion remove future influence from all derived artifacts.
7. Memory never represents or expands consent, policy, connector scope, budget, mode, or an execution grant.
