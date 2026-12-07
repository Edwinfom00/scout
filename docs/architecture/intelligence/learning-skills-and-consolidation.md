# Learning, skills, and consolidation

Status: **Established for M0.3**.

## Feedback-driven learning

Learning begins with an immutable, classified signal:

```text
LearningSignal {
  signalId
  tenantId
  agentId
  signalType: correction | preference | explicit-feedback | interaction | outcome
  subjectReference
  evidenceReferences[]
  sourceExecutionId?
  observedAt
  contentHash
}

LearningProposal {
  proposalId
  tenantId
  derivedFromSignalIds[]
  proposedMemoryKind
  proposedAssertion
  learnerVersion
  confidenceAssessment
  contradictionReferences[]
  state: proposed | accepted | rejected | superseded
}
```

Explicit corrections and declared preferences follow their owner command immediately after validation. Interactions and outcomes may create proposals, not facts. A versioned learner can aggregate repeated signals, but support count alone cannot turn correlation into verified evidence.

Promotion applies deterministic rules:

- a correction supersedes the targeted inference or user assertion and invalidates derivatives;
- a preference remains a preference and does not rewrite professional evidence;
- explicit feedback may affect ranking or drafting under a versioned policy;
- an observed outcome may adjust a private source-reliability or strategy inference with provenance;
- conflicting or materially sensitive proposals require user review;
- no proposal changes policy, consent, connector scope, mode, budget, capability status, or execution authority.

Every future use records the accepted memory version. Learning does not retroactively change the explanation of a completed decision or external action.

## Skill model

A skill is immutable procedural memory with an executable contract:

```text
SkillVersion {
  skillId
  version
  scope: platform | tenant-private
  tenantId?: required for tenant-private
  status: candidate | validated | active | deprecated | retired | quarantined
  inputSchemaVersion
  outputSchemaVersion
  procedureDefinition
  procedureHash
  requiredCapabilities[]
  requiredConsentClasses[]
  allowedModes[]
  sideEffectClass
  idempotencyContract
  checkpointSchemaVersion
  costClass
  tokenBudgetPolicyVersion
  escalationConditions[]
  compatibility
  evaluationSuiteVersion
  provenanceSetId
  createdAt
  activatedAt?
}
```

Versions are content-addressed and monotonically identified within a skill. Any procedure, schema, capability, side-effect, idempotency, checkpoint, cost, token, or escalation change creates a new version. Executions pin the exact version and never float to latest during resume.

Compatibility declares whether a new version can read old inputs, outputs, and checkpoints. An incompatible version does not resume an old execution. Deprecation stops new planning but preserves readers needed for recovery. Retirement occurs only after no recoverable execution or retained audit reference requires the version.

## Skill acquisition and activation

Scout may identify repeated successful execution patterns and produce a private skill candidate:

1. Select only completed or explicitly accepted traces with compatible goals and outcomes.
2. Replace concrete tenant values with typed parameters while retaining private provenance.
3. Infer a bounded procedure, checkpoints, failure branches, required capabilities, cost, and escalation as an untrusted proposal.
4. Validate schemas, termination, side effects, idempotency, authority gates, token budget, and checkpoint recovery.
5. Evaluate against versioned positive, negative, adversarial, duplicate-delivery, and interruption cases.
6. Activate only through the Skills owner command after required user or release approval and capability registration.

A candidate cannot execute, schedule itself, acquire permissions, or edit its evaluation suite. Failure or regression quarantines it for new work without altering completed history.

Tenant traces and tenant-private candidates never train or create a public platform skill automatically. A platform skill is a separately authored or reviewed release with public/non-personal provenance and its own acceptance record. M0.3 does not create a self-authoring marketplace.

Feedback on a skill records a signal and may propose a new version. It never mutates the active version. Success metrics cannot override a safety, consent, or provenance failure.

## Consolidation

Consolidation reduces retrieval cost while preserving reversibility:

| Input | Output | Required links |
|---|---|---|
| Related episodes | Episode summary and candidate preference/inference | Every source episode and consolidation rule version |
| Repeated decisions | Strategy summary or skill candidate | Decision versions, outcomes, rejected alternatives, learner version |
| Knowledge chunks | Deduplicated chunk set or validated summary | Source document versions, locators, chunker/summarizer versions |
| Terminal working memory | Accepted artifacts, episode, decision, and minimal recovery record | Execution, step, checkpoint, and input versions |
| Obsolete inferences | Superseding inference or retraction | New evidence and contradiction resolution |

Consolidated artifacts are derived cacheable memory, not a replacement for provenance. Their confidence cannot exceed what their evidence and method justify. Consolidation uses bounded, checkpointed batches and the same dependency invalidation rules as other processing.

Raw episodes remain subject to the accepted retention policy. A correction or deletion invalidates summaries and proposals derived from the affected episode. Re-consolidation excludes deleted inputs and cannot resurrect their content from an old summary, embedding, cache entry, or checkpoint.

Working memory closes as follows:

- validated material outputs become owner records or knowledge artifacts;
- why a path was selected becomes decision memory;
- what happened becomes episodic memory;
- resumable state remains in the immutable execution checkpoint chain;
- temporary unaccepted payloads expire or are deleted under retention policy.

## Failure scenarios

| Scenario | Required behavior |
|---|---|
| Outcome signal conflicts with user correction | Preserve both provenance; correction controls future personal behavior; do not promote the conflicting inference |
| Learner produces an unsupported fact | Reject proposal and record validation failure; never write it as verified semantic memory |
| Candidate skill requests undeclared capability | Validation fails and candidate remains non-executable |
| Active skill regresses | Quarantine for new work, preserve pinned recovery support, and require a new version |
| Resume encounters incompatible checkpoint reader | Keep execution paused and use its pinned compatible reader or an explicit migration; never reinterpret silently |
| Consolidation loses a provenance edge | Reject the output as corrupt and retain source memories |
| Private trace is proposed for public skill learning | Reject publication and record a security review event |

## Invariants

1. Learning is append-only and reversible through versions, retractions, and dependency invalidation.
2. No learning output expands authority or changes a verified fact without its owner command and evidence rules.
3. Every executable skill is active, immutable, capability-registered, version-pinned, and evaluation-backed.
4. Consolidation never breaks the path to source provenance or prevent correction and deletion.
5. Private skill acquisition and feedback remain private unless a separate non-personal release process creates a platform skill.
