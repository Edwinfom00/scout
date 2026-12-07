# Data lifecycle and incident response

Status: **Established for M0.6 process and security invariants**. Retention durations, statutory exceptions, legal notice duties, and response-time objectives remain **Open**.

## 1. Audit and security evidence

The audit system is a restricted record of security-relevant facts, not a second store for full conversations, CVs, tokens, or provider payloads. Each record is tenant-scoped where private and carries a correlation ID. Capture at minimum:

- actor identity or system execution, tenant and agent references, and authority kind;
- event type, operation, capability, target reference, and timestamp;
- decision (`allow`, `deny`, `requires_user`), stable reason code, and policy/consent/capability versions;
- approval identifier and approved content/target hash where applicable, not unnecessary full text;
- execution, step, idempotency, provider receipt, and outcome references;
- revocation, kill-switch, deletion, export, security configuration, and privileged access events;
- redaction/pseudonymization state and retention class.

Audit access is role-limited and purpose-bound. Routine logs must not contain OAuth credentials, refresh tokens, signed URLs, full CVs, complete prompt contexts, or unredacted application answers. User-facing explanations contain only information the tenant is entitled to see; operational security records do not become cross-tenant projections. Tamper evidence and append-only controls must be selected and tested during implementation, not assumed by this document.

## 2. Retention policy design

Every data class needs an approved purpose, owner, retention trigger, deletion behavior, legal basis/exception review, backup treatment, and provider copy inventory before implementation. This milestone intentionally defines no duration.

| Data class | Owner | Required lifecycle behavior | Duration status |
|---|---|---|---|
| OAuth connection references and credentials | Connections / provider secret store | Revoke on disconnect/deletion; delete or invalidate secret at provider; retain only minimal connection audit | **Open** |
| CV source files and extracted text | CVs and Files | Private access; delete source and derivatives together unless exception approved; track object-store confirmation | **Open** |
| Profile and typed private memory | Profile / Intelligence | User correction supersedes; deletion immediately blocks retrieval and invalidates derivatives | **Open** |
| Delegation policy, consent, agreement acceptance | Delegation / Consent | Immutable approved versions; revocation creates a state event; delete/anonymize subject to approved legal obligations | **Open** |
| Executions, checkpoints, action receipts | Execution / Audit | Reconcile in-flight effects; retain minimal evidence needed for user and operational accountability | **Open** |
| Model prompts and provider transcripts | Owning PAR feature/provider contract | Minimize; avoid persisting full prompt where references/hashes suffice; honor deletion and provider retention contract | **Open** |
| Cache, embeddings, search indexes, compiled context | Derivative owner | Rebuildable; invalidate immediately on correction, consent boundary, or deletion; delete in cleanup | **Open** |
| Agent persona versions (M0.10) | Agent Persona | Active version needed for operation; superseded versions kept only to explain what the user saw | **Open** |
| Conversation turns, agent sessions, context anchors (M0.10) | Conversation | Private; transcript is not memory; deletion also removes derived proposals not yet confirmed | **Open** |
| Notifications, recommendations, onboarding progress (M0.10) | Notifications, Conversation, Onboarding | Projections of committed facts; delete with the tenant; no out-of-app copies retained by Scout | **Open** |
| AI processing consent records (M0.10) | Consent | Immutable versions; revocation is a state event; same legal review as other consents | **Open** |
| Global public opportunity facts | GDE | Retain only with independent public provenance; remove any tenant-derived association | Not personal retention; source-specific schedule **Open** |
| Security event and access logs | Security/Audit | Minimize and restrict; protect incident evidence; no blanket indefinite retention | **Open** |
| Backups and disaster-recovery snapshots | Operations | Document expiry, restore-time deletion replay, encryption and access | **Open** |

The product and legal owners must approve exact periods and exception handling before launch. A platform limitation, provider contract, legal hold, or statutory duty is not an implicit blanket exception; it must be documented, minimized, disclosed as appropriate, and reviewed by counsel. If no approved retention rule exists for a new data class, do not persist it beyond the minimum active processing needed to complete the user-requested operation.

## 3. Memory deletion and correction

Memory deletion is a control-plane event, not only removal of a canonical row.

1. Authenticate the owner and resolve tenant scope from trusted membership.
2. Immediately mark the memory subject deleted/blocked so retrieval, matching, context compilation, learning, and action planning cannot use it.
3. Cancel or pause queued/running work that depends on the item; re-evaluate any pending approval or grant.
4. Traverse owner-recorded provenance/dependency edges to find chunks, summaries, context manifests, embeddings, caches, search indexes, derived evaluations, pending messages, and exports.
5. Send deletion commands to object storage and any provider holding a copy, where supported and contractually available. Keep only a minimal deletion receipt and non-content identifiers needed to track completion.
6. Reconcile asynchronous deletion, retry safe idempotent removal, and expose truthful pending/failed/complete status.
7. Ensure future builds and restores replay deletion tombstones before serving data.

Corrections supersede prior facts rather than rewriting the basis of completed decisions. Existing completed actions retain the minimum provenance needed to explain what happened, subject to approved retention and erasure rules. New planning uses the correction immediately. Deleting a preference removes its future influence and invalidates derived indexes; it does not silently alter a user-approved application already submitted.

## 4. Account and workspace deletion

Deletion is tenant-wide and coordinated through owner-module contracts. The first committed step is a tombstone and authority freeze: revoke OAuth grants, invalidate execution grants, stop new missions, reject new uploads and inference, and cancel/stop work safely. Then each module reports its owned records and deletion outcomes. A module cannot delete another module's rows directly.

Deletion inventory includes account and membership references; personal agent, persona versions, and profile; onboarding progress; agent sessions, conversation turns, recommendations, and notifications; source CVs and uploaded objects; extracted text and facts; targets and geography; templates and private matches; typed memory and learning; policy, consents, and approvals; connections and provider-held data; executions, checkpoints, action receipts and projections; outbox/inbox payloads; caches, embeddings, indexes and compiled contexts; exports; telemetry and backups.

The coordinator retains a per-module completion ledger. If an external effect has already happened, it cannot be undone by account deletion; report it and preserve the minimal approved audit evidence. If a provider cannot confirm removal, disclose the limitation and keep deletion in a truthful pending/exception state. Global opportunity records remain only if the GDE can prove independent public provenance and remove private association; otherwise remove or re-evaluate them.

Account deletion, legal hold, identity recovery, and account reinstatement need a professionally reviewed product/legal policy. No data duration or statutory exception is selected here.

## 5. Incident response

An incident is suspected unauthorized access, disclosure, integrity change, credential compromise, policy/consent bypass, unsafe external action, loss of audit integrity, or prolonged loss of recoverability. The playbook applies to user reports, automated detections, provider notices, and internal discovery.

### Response phases

1. **Detect and classify:** create a restricted incident record; preserve the initial report, timestamps, affected systems/tenants, and confidence. Do not expose one tenant's incident details to another.
2. **Contain:** activate the narrowest effective kill switch; revoke or rotate affected credentials; disable the capability/source; invalidate grants; pause affected work; block compromised sessions or callbacks.
3. **Preserve and scope:** protect necessary evidence with access controls; determine affected data classes, tenants, time range, actions, provider copies, and whether external effects completed. Avoid broad content collection.
4. **Eradicate:** close the root cause, remove unauthorized access or payloads, invalidate unsafe skills/configuration, rotate secrets, and patch/repair only after a bounded review.
5. **Recover:** restore from trusted backups or reprocess from canonical records; replay deletion tombstones and revocations; validate tenant boundaries, grant state, action history, and idempotency before enabling work.
6. **Communicate:** use counsel-approved and jurisdiction-specific procedures for user, regulator, partner, and provider notices. No notice threshold or deadline is invented by this architecture document.
7. **Learn:** document timeline, impact, decisions, control gaps, corrective actions, owner, and validation; update threat model, acceptance tests, and policy versions where appropriate.

### Recovery constraints

- Restore must not reinstate revoked permissions, deleted memory, or spent budget as active.
- Provider acceptance with uncertain outcome remains `unknown` until reconciled; never replay solely to make status appear complete.
- Recovered logs and backups retain original tenant scope and access restrictions.
- A kill switch is not cleared by the same automated workload it halted.
- Resumption requires a named accountable operator, recorded reason, health checks, and current user authority; broader permissions require user reapproval.
- Incident investigation access is limited and auditable; the incident is not a blanket authorization to inspect unrelated tenant data.

## 6. Failure scenarios

| Scenario | Containment | Recovery / user-visible state |
|---|---|---|
| OAuth credential appears in application logs | Disable affected operation; restrict logs; rotate/revoke credential; preserve redacted incident evidence | Reauthorize only after exposure assessment; show affected connection as compromised |
| Private CV is accessible without tenant authorization | Disable object delivery globally or for affected store; revoke signed access; enumerate exposures | Verify private configuration and tenant authorization tests before restore; disclose per approved incident policy |
| Cross-tenant query or embedding bug discovered | Stop impacted reads/writes and retrieval; disable relevant endpoint/index | Identify exposure scope, purge unsafe derivatives, verify isolation tests and restore |
| Prompt injection reached an external-action path | Disable implicated skill/capability; revoke grants; reconcile provider requests | Correct deterministic boundary, test adversarial inputs; do not rely solely on classifier improvement |
| Database unavailable during revoke or kill switch | Use independently available emergency control if accepted; deny all new side effects | Recover canonical consent state and reconcile action records before resumption |
| Deletion worker fails partway through | Keep tombstone active and all data inaccessible; retry only idempotent owner commands | Show deletion pending with affected categories; escalate unresolved provider/object cases |
| Backup restore resurrects deleted records | Keep affected tenant/workspace unavailable | Replay tombstones/revocations, rebuild derivatives, validate before enabling |
| Provider accepted submission but action receipt is absent | Pause related work and prevent replay | Reconcile by provider identifiers or require user follow-up; show unknown until resolved |
| Audit subsystem is unavailable | Deny high-impact external actions that require durable audit | Restore audit integrity and reconcile actions before resuming; never synthesize missing success evidence |
| Emergency kill switch activated in error | Keep it active until authorized review | Record cause, verify affected work and user authority, then clear explicitly without automatic replay |

## 7. Open operational choices

The following require accepted policy and, where applicable, legal/security review: data retention schedule; backup retention and deletion replay timing; provider deletion guarantees; incident severity definitions and notification deadlines; recovery time and recovery point objectives; on-call ownership; breach-notice process; log integrity mechanism; customer support access model; and exact kill-switch propagation objectives. None may be guessed in implementation.
