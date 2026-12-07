# Intelligence Cache and incremental processing

Status: **Established for M0.3**.

## Cache role

The Intelligence Cache stores reusable derived artifacts in Neon PostgreSQL. It is not canonical memory and does not replace owner queries. Representative artifacts include normalized extraction, knowledge chunks, embeddings, match features, summaries, retrieval candidate sets, compiled contexts, and validated model outputs.

Public and private cache repositories and physical tables are separate. A public entry is computed only from public dependencies. A private key and every private dependency edge carry trusted tenant scope.

```text
CacheEntry {
  cacheEntryId
  scope
  tenantId?
  artifactType
  artifactReference
  cacheKey
  inputHash
  dependencySnapshotHash
  processorVersion
  modelConfigurationVersion?
  promptOrTemplateVersion?
  skillVersion?
  state: valid | stale | building | failed | deleted
  createdAt
  validatedAt
  expiresAt?
  accessCount
  lastAccessedAt?
}

CacheDependency {
  cacheEntryId
  dependencyType
  dependencyId
  dependencyVersion
  dependencyContentHash
  role
}
```

The cache key is a canonical hash of scope, tenant where private, operation, normalized inputs, dependency versions, processor, model, prompt, skill, compiler, tokenizer, and budget-policy versions relevant to the artifact. Secrets, raw credentials, and unstable timestamps are excluded. Current time is included only when the computation is time-dependent.

## Deterministic reuse-first strategy

For every expensive operation, use the first valid level that satisfies the requested contract:

1. **Completed outcome.** Return an already committed domain or execution result for the same idempotency identity.
2. **Exact cache.** Reuse an artifact whose key and dependency snapshot are valid.
3. **Canonical memory.** Answer from current structured facts, approved templates, skill versions, or knowledge chunks without inference.
4. **Incremental derivation.** Reprocess only changed dependencies and merge with unchanged validated artifacts.
5. **Bounded retrieval.** Retrieve additional existing evidence under the Context Compiler budget.
6. **New inference or provider work.** Invoke a model or provider only when prior levels cannot meet the contract and cost, authority, and freshness checks allow it.

The selected level and rejection reason for each earlier level are recorded in an execution or compilation manifest. Reuse never bypasses current authorization or freshness requirements.

## Dependency invalidation

Every derived artifact declares direct versioned dependencies. Dependencies include memory versions, public opportunity versions, source observations, knowledge chunks, policy-relevant configuration, skills, prompts, processors, embedding models, compiler versions, token-budget policies, and tokenizer versions.

The owning command commits a source change and scoped outbox event atomically. An invalidation consumer marks direct dependents stale and advances a scope-specific dependency generation. Transitive dependents become ineligible through generation or snapshot mismatch and are rebuilt on demand or by bounded background work.

Read-time validation compares the entry's dependency snapshot with current owner versions. Therefore delayed or lost invalidation delivery may reduce cache hits but cannot make a stale entry eligible. Time-based freshness is checked at read time even when no event occurred.

| Change | Required invalidation |
|---|---|
| Fact correction or retraction | Dependent inferences, summaries, matches, decisions, contexts, embeddings when indexed text changed |
| Private deletion | All private derivatives, cache keys, embeddings, contexts, consolidation outputs, and pending checkpoints containing the record |
| Public opportunity version | Public derivatives and private derivatives that recorded the prior public version; no private data flows back to public processing |
| Skill, prompt, processor, model, compiler, tokenizer, or budget policy version | Only artifacts whose contract includes the changed version |
| Freshness transition | Uses requiring that freshness class; immutable historical views may remain |
| Authority change | Compiled informational context may remain evidence, but pending action plans and grants become unusable and must be reauthorized |

Invalidation is monotonic. A stale or deleted entry cannot return to valid; a rebuild creates a new entry or generation. Fan-out is bounded and resumable. It never holds a user transaction open while recomputing descendants.

## Incremental processing

```text
ProcessingRun {
  processingRunId
  scope
  tenantId?
  processorName
  processorVersion
  subjectType
  subjectId
  inputVersion
  inputHash
  state: planned | running | checkpointed | completed | failed | cancelled
  leaseOwner?
  leaseExpiresAt?
  startedAt
  completedAt?
}

ProcessingCheckpoint {
  processingRunId
  checkpointSequence
  inputCursor
  dependencyWatermark
  acceptedOutputReferences[]
  emittedEventIds[]
  nextWorkDescriptor
  checkpointSchemaVersion
  committedAt
}
```

A unique processing identity is derived from scope, tenant where private, processor, processor version, subject, input version, and normalized input hash. Concurrent claims use an atomic lease. Duplicate delivery returns the committed result or resumes the same run.

Processors consume version changes or content-addressed diffs, not full tenant histories by default. They partition bounded work units, checkpoint accepted outputs and the next cursor atomically, and publish follow-up events through the outbox. Merge functions are deterministic for the same ordered inputs and versioned rules.

If a source changes while processing, the run either completes as a historical derivative bound to the old version or cancels as superseded. It never relabels an old result as current.

## Failure scenarios

| Scenario | Required behavior |
|---|---|
| Invalidation event is delayed or duplicated | Read-time dependency validation rejects stale data; duplicate processing is idempotent |
| Cache payload exists but dependency row is missing | Treat as corrupt and miss; quarantine for repair |
| Worker dies during a fan-out | Resume from checkpoint and generation; do not mark descendants valid prematurely |
| Embedding model changes | Build a new versioned index incrementally; old entries are ineligible for the new contract |
| Private correction races with compilation | Version check fails the compilation commit; retry against the corrected snapshot |
| Public processor receives a private dependency | Reject before processing, record a security event, and publish nothing |
| Cache storage is unavailable | Fall back to canonical owner reads when safe; do not bypass freshness, token, cost, or authority controls |

## Invariants

1. A cache hit proves exact scope, key, dependency, and contract-version compatibility.
2. Cache failure affects efficiency, not canonical correctness.
3. Recompute work is idempotent and bounded by durable checkpoints.
4. No invalidation path moves private content or derived signals into a public namespace.
5. Deletion tombstones prevent a delayed processor or replayed event from resurrecting removed memory.
