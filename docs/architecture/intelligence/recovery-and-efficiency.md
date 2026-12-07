# Durable recovery and efficiency

Status: **Established for M0.3**.

## Durable checkpointing

Intelligence work uses the Execution module lifecycle and PostgreSQL outbox. The intelligence owner stores processing runs and accepted outputs; the Execution module owns orchestration, retry, cancellation, and execution-level checkpoints. A checkpoint references owner records rather than duplicating private payloads where possible.

```text
IntelligenceCheckpoint {
  executionId
  stepId
  processingRunId
  sequence
  scope
  tenantId?
  inputSnapshotHash
  dependencyWatermark
  processorVersion
  skillVersion?
  compilerVersion?
  checkpointSchemaVersion
  completedWorkUnitKeys[]
  acceptedOutputReferences[]
  pendingWorkDescriptor
  budgetConsumption
  tokenConsumption
  emittedEventIds[]
  committedAt
}
```

Checkpoint commit atomically records accepted owner output, consumption, next work, and outbox events whenever they share the owner transaction. Cross-owner progress uses committed references and events; it is never simulated as one distributed transaction.

## Idempotent recovery

On start or retry:

1. Reload trusted scope and current execution state from Scout storage.
2. Resolve the pinned skill, processor, compiler, checkpoint schema, budget policy, and input versions.
3. Reject a cancelled, deleted, tenant-mismatched, incompatible, or superseded run.
4. Revalidate dependencies, freshness, authority where an external effect may follow, and remaining token/cost/time budget.
5. Reconcile any claimed or ambiguous external/model/provider work from its idempotency record.
6. Load the highest committed compatible checkpoint and verify its content hash and referenced owner outputs.
7. Skip work-unit keys with accepted outcomes; resume at the first uncommitted bounded unit.
8. Commit the next checkpoint with compare-and-set sequence and publish events through the outbox.

Work-unit keys derive from scope, tenant where private, execution, step, processor/skill version, subject, input version, and unit ordinal or content hash. A duplicate worker either observes the accepted result or loses the atomic claim. It cannot create a second active output.

A checkpoint is not proof that a provider side effect completed. Ambiguous external outcomes follow the established action-history reconciliation contract. Model inference without an accepted committed output may be repeated under the same logical work key and recorded as another attempt; only one validated result becomes active.

## Failure scenarios

| Scenario | Required behavior |
|---|---|
| Worker stops before checkpoint commit | Discard uncommitted derivative and retry the same work key |
| Worker stops after commit but before acknowledgement | Duplicate delivery reads and returns the committed outcome |
| Checkpoint references a missing owner output | Mark corrupt, stop at the prior valid checkpoint, and repair or recompute safely |
| Dependency changes during recovery | Invalidate affected work, preserve historical output, and resume from the earliest impacted unit |
| Correction or deletion arrives during a run | Tombstone blocks new reads; cancel or rebase affected units; clean every derivative |
| Token budget is exhausted mid-run | Stop before another model call, commit consumption and resumable state, then pause or split under an approved budget |
| Database is unavailable | Start no intelligence mutation or external effect; retry from durable state when restored |
| pgvector index is unavailable or corrupt | Use contract-satisfying structured/lexical retrieval or pause; rebuild from canonical chunks |
| Two workers consolidate the same episodes | Atomic work claim admits one active result; the other returns it |
| Old deployment cannot read a checkpoint | Leave work paused until a compatible reader or explicit migration is available |

## Measurable efficiency indicators

Metrics are partitioned by public/private scope and coarse operation class. They do not label tenant IDs, memory IDs, raw queries, or private content.

| Indicator | Definition | Correctness guard |
|---|---|---|
| Reuse rate | Requests satisfied at reuse levels 1-3 / eligible expensive-operation requests | A hit counts only after dependency validation |
| Model-call avoidance | Eligible requests completed without new inference / eligible requests | Quality and mandatory-evidence contract still passes |
| Input-token avoidance | Estimated tokens of valid artifacts reused instead of regenerated / baseline regeneration tokens | Uses the same tokenizer and task class |
| Context utilization | Included non-reserved input tokens / available non-reserved input tokens | Budget overflow count is zero |
| Retrieval precision proxy | Retrieved items used in accepted output or cited explanation / retrieved items | Report by task class; user feedback remains separate |
| Provenance coverage | Rendered memory items with accessible provenance / rendered memory items | Must be 100% |
| Incremental work ratio | Changed work units processed / total units in affected subjects | Lower is better only when output equivalence passes |
| Recompute amplification | Derived units recomputed / directly changed source units | Investigate unbounded fan-out |
| Invalidation lag | Time from source commit to dependent stale mark | Read-time validation still prevents stale reuse |
| Stale-reuse violations | Invalid cache/context results served as valid | Must be zero |
| Deletion influence violations | Deleted content retrieved, compiled, learned from, or resurrected | Must be zero |
| Recovery replay rate | Retried units returning a prior committed outcome / retried units | Track separately from failures |
| Duplicate active outcomes | More than one active result per logical work key | Must be zero |
| Checkpoint recovery success | Interrupted eligible runs resumed without manual reconstruction / eligible interrupted runs | Never counts incompatible silent reinterpretation |
| Consolidation reduction | Source retrieval tokens before consolidation minus after / before | Must preserve provenance and evaluation quality |
| Skill reuse rate | Eligible executions using an active existing skill / eligible executions | Does not reward unsafe generalization |
| Skill regression rate | New skill-version evaluation or production failures / uses | Safety or authority failures are release blockers |

Numeric performance targets beyond the zero/complete correctness guards are **Open** until representative workloads establish a baseline. Each release candidate must publish the numerator, denominator, sample window, task-class mix, and applicable version configuration so improvements cannot be claimed from changed measurement.

## Operational invariants

1. Recovery begins only from committed Scout state, never vendor run history or transient model state.
2. Each logical work unit has at most one active accepted outcome.
3. A retry consumes budget exactly once per actual attempt and never hides prior consumption.
4. Old checkpoint readers remain available while recoverable executions pin them, or an explicit tested migration is provided.
5. Correctness metrics are evaluated before efficiency; cache or consolidation gains cannot excuse stale, unprovenanced, cross-scope, or deleted influence.
