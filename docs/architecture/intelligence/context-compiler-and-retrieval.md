# Context Compiler and memory retrieval

Status: **Established for M0.3**.

## Responsibility

The Context Compiler creates the smallest evidence-bearing context that satisfies a declared task contract. It is a PAR application service for private work and a GDE application service for public processing; the two use separate repositories and retrieval plans. It does not grant authority, decide truth, or persist model output as memory.

## Compile contract

```text
CompileContextRequest {
  scope
  tenantContext?: required for private
  taskClass
  goalHash
  subjectReferences[]
  skillVersion?
  audience
  requiredEvidenceClasses[]
  freshnessRequirement
  retrievalPolicyVersion
  contextBudgetPolicyVersion
  modelConfigurationVersion
  tokenizerVersion
  asOf
}

ContextManifest {
  contextId
  requestHash
  scope
  tenantId?
  compilerVersion
  retrievalPolicyVersion
  contextBudgetPolicyVersion
  modelConfigurationVersion
  tokenizerVersion
  dependencySnapshotHash
  items[]: memoryVersion, provenanceReference, purpose, score, tokenCount
  conflicts[]
  exclusions[]: candidateReference, reasonCode
  truncations[]
  tokenAllocation
  compiledContentHash
  createdAt
}
```

The compiler output and manifest commit together. A cached compilation is reusable only when the request, audience, scope, dependencies, freshness, compiler, retrieval, model, tokenizer, and budget policy still match.

## Compilation stages

1. Validate task class, audience, scope, tenant context, required evidence, and all versioned configuration.
2. Resolve exact structured and pinned evidence first: active user corrections, verified facts, current public facts, skill contract, and current task state.
3. Attempt exact cache and reusable knowledge artifacts.
4. Create a bounded retrieval plan by allowed memory kinds, subjects, time ranges, sensitivity, and freshness.
5. Retrieve candidates within the scope using structured predicates, PostgreSQL full-text search, and pgvector similarity as appropriate.
6. Join provenance and current versions, discard deleted, superseded, unauthorized, stale-for-purpose, incompatible, or dependency-invalid candidates.
7. Group duplicates and contradictions, then deterministically rerank the bounded candidate set.
8. Allocate tokens by policy and render canonical sections with stable ordering.
9. Recount using the target tokenizer, trim by deterministic rules if required, and fail if mandatory evidence cannot fit.
10. Persist the manifest and, when authorized, invoke the model with the compiled context.

## Retrieval and ranking

Vector similarity is candidate generation, not final ranking or truth. pgvector queries always include public-only or exact tenant predicates before candidate selection. Public and private vector indexes are never queried together.

Hybrid retrieval combines:

- exact identifiers and active versions;
- structured filters for kind, subject, validity, sensitivity, provenance, confidence, and freshness;
- lexical relevance for names, quoted text, and rare terms;
- vector similarity for semantic recall;
- graph expansion over declared provenance and dependency edges within a bounded depth.

The retrieval policy defines integer weights and normalization for relevance, evidence authority, verification/confidence, freshness-for-purpose, explicit user priority, and diversity, plus penalties for contradiction or redundancy. Approximate search may oversample candidates, but final ranking is deterministic. Ties sort by evidence class, observed time, stable type priority, and memory ID. The manifest records raw features, policy version, final score, and exclusion reason.

Corrections and pinned verified facts are mandatory when relevant. Conflicting claims are included as an explicit conflict or excluded with a reason; the compiler never silently merges them. Low-confidence inference cannot displace required verified evidence solely because its vector similarity is higher.

## Token budget

Every model-capable task has a versioned hard budget before compilation:

```text
ContextBudget {
  modelContextLimit
  maxInputTokens
  reservedOutputTokens
  reservedSystemAndSafetyTokens
  reservedToolProtocolTokens
  mandatoryEvidenceTokens
  taskStateTokens
  retrievedMemoryTokens
  optionalExampleTokens
  contingencyTokens
}
```

The budget must satisfy:

```text
maxInputTokens + reservedOutputTokens + reservedToolProtocolTokens
  <= modelContextLimit

renderedInputTokens <= maxInputTokens
```

Allocation order is fixed:

1. system, safety, task contract, and schema;
2. current authority-safe task state and skill version;
3. pinned corrections, verified evidence, and required provenance;
4. freshness and conflict notices;
5. relevant episodic, decision, knowledge, and procedural memory;
6. optional examples and lower-confidence inferences.

No category may borrow from reserved output, safety, or tool-protocol capacity. Within a category, stable ranking controls inclusion. Oversized knowledge is represented by provenance-linked extracts or a current validated summary; it is not blindly truncated mid-claim. If mandatory sections do not fit, compilation returns `context_budget_insufficient` and the task must select a larger approved model budget, split into checkpointed subtasks, or request user narrowing.

Exact numeric limits belong to the versioned model and cost configuration. Missing or internally inconsistent limits fail closed. Token counts use the declared tokenizer version; character estimates cannot authorize a model call.

## Retrieval outcomes

```text
RetrieveMemory(query, audienceContext) -> {
  candidates
  provenance
  conflicts
  dependencySnapshot
  retrievalPolicyVersion
}

CompileContext(request) ->
  CompiledContext | ContextBudgetInsufficient | EvidenceUnavailable | ScopeDenied
```

Stable error codes distinguish no evidence, stale evidence, conflicting evidence, authorization denial, budget exhaustion, corrupt dependency, and unavailable index. Index unavailability may use structured and lexical retrieval if the task contract remains satisfied; it never widens scope or omits mandatory evidence silently.

## Invariants

1. The same authorized candidate set, versions, policy, clock, tokenizer, and budget produce the same ordered manifest and content hash.
2. Scope filtering occurs before all lexical and vector candidate selection.
3. Every rendered memory item is traceable to an active version and audience-safe provenance.
4. Compiled context cannot alter memory, authority, or execution state.
5. Input and output reservations never exceed the declared model context limit.
6. A stale cached context cannot be reused after correction, deletion, invalidation, freshness transition, or contract-version change.
