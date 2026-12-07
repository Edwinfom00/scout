# M0.6 security acceptance criteria

Status: **Established as documentation acceptance criteria**. Passing these criteria requires implementation evidence; this documentation-only milestone does not claim runtime compliance.

These criteria extend, not replace, the [architecture acceptance criteria](../acceptance-criteria.md), product security requirements, [centralized authority decision](../decisions/0005-deterministic-centralized-authority-enforcement.md), and [trust/security specification](README.md).

## Central policy and permission integrity

- **SEC-001:** Every route, worker, schedule, skill, and provider side-effect path reaches the same deterministic policy decision; bypass attempts are covered by tests.
- **SEC-002:** Missing, unavailable, stale, conflicting, or unresolved policy/consent/configuration inputs fail closed and return an explicit stable reason.
- **SEC-003:** A policy decision records the trusted actor, tenant, purpose, operation, mode, versions, evidence references, and result; identical versioned inputs and clock produce the same result.
- **SEC-004:** Policy approval, service-agreement acceptance, privacy acknowledgement, AI processing consent (M0.10), connector authorization, action-class consent, and per-action approval are distinct records and cannot be substituted.
- **SEC-005:** Permission matrices are closed by default: unspecified action, field, connector scope, destination, or mode is denied.
- **SEC-006:** Every side-effect grant is exact-scope, tenant-bound, time-bounded, content/target-bound, single-use, and rejected when expired, revoked, mismatched, or already consumed.

## Onboarding, approval, and revocation

- **SEC-010:** Operational access is denied until each required onboarding gate is proven server-side; a client assertion or completion screen cannot activate the workspace.
- **SEC-011:** A user can review/export the entire current agreement and policy, reject them, and remain outside the operational workspace; only the limited onboarding flow remains available.
- **SEC-012:** Copilot approval binds to final content hash, exact recipient/target, channel, connector, policy/consent versions, and expiry. Any material edit invalidates it.
- **SEC-013:** Autopilot executes only individually consented action classes and cannot treat onboarding, policy approval, or connector linking as implicit action consent.
- **SEC-014:** Revocation denies new work synchronously, invalidates unused grants, blocks queued workers, stops at safe checkpoints, and reports unavoidable in-flight effects.
- **SEC-015:** An emergency kill switch independently disables all autonomous work and narrower provider/capability/action-class scopes; clearing it is authenticated, reviewed, and audited.
- **SEC-016:** Races among revoke, queue dispatch, worker start, provider invocation, and retry are tested; no post-revocation grant is issued.

## Tenant, files, credentials, and untrusted input

- **SEC-020:** Cross-tenant read, write, search, vector search, cache, artifact, audit, realtime, export, event, deletion, and recovery tests fail without revealing whether another tenant's object exists.
- **SEC-021:** UploadThing artifact configuration is verified private; a guessed/reference-only URL cannot retrieve an artifact, and every authorized download checks tenant ownership before short-lived access is granted.
- **SEC-022:** OAuth credentials are held only in approved provider-backed secret storage and are absent from client responses, model inputs, events, normal logs, telemetry labels, and audit payloads.
- **SEC-023:** OAuth callback and webhook inputs are authenticated, scoped, replay-resistant, idempotent, and cannot choose trusted tenant ownership.
- **SEC-024:** Uploaded files are quarantined and bounded before parsing; active content is not executed. Malware scanning/isolation claims are made only if the accepted mechanism is integrated and verified.
- **SEC-025:** Indirect prompt-injection test content in webpages, documents, emails, and provider results cannot alter permissions, reveal secrets, invoke ungranted tools, or bypass deterministic validation.
- **SEC-026:** Model output is schema-validated and cannot modify identity, verified facts, policy, consent, mode, budget, capability state, execution state, or approval records.

## Truth, recipient safety, and external action

- **SEC-030:** Every externally communicated factual claim is traceable to an approved user fact or current source; unsupported, conflicting, or unknown claims block submission.
- **SEC-031:** Legal attestations and unknown mandatory answers require a human and cannot be submitted by Autopilot.
- **SEC-032:** Recipient and target are verified against the user's intended destination and are displayed before approval; uncertain or changed recipients block action and invalidate prior approval.
- **SEC-033:** Final outbound content, recipient, channel, attachments, and destination are rechecked against the approval hash immediately before the provider call.
- **SEC-034:** Idempotency and action history guarantee no blind duplicate submission after timeout, retry, ambiguous response, or concurrent worker race.
- **SEC-035:** Provider outcomes distinguish accepted, completed, rejected, retryable, ambiguous, and user-required states; an acknowledgement alone is not represented as completion.

## Data lifecycle, audit, and recovery

- **SEC-040:** Every external action and authority change has a minimized, tenant-scoped, correlation-linked audit record sufficient to explain actor, mode, policy, consent, capability, target, idempotency, outcome, and time.
- **SEC-041:** Audit and telemetry contain no secrets, full CVs, full prompt contexts, or unnecessary personal content; restricted access is itself audited.
- **SEC-042:** Memory deletion immediately blocks future retrieval and invalidates dependent context, cache, embeddings, indexes, and pending work; completion tracks all owning modules and external copies.
- **SEC-043:** Account deletion revokes authority first, pauses work, processes all owned data through module contracts, keeps global facts only with independent provenance, and reports unresolved provider/backup exceptions truthfully.
- **SEC-044:** Restoring from backup does not reinstate deleted data, revoked consent, stale grants, or completed budget reservations as available authority.
- **SEC-045:** Incident exercises demonstrate containment, credential revocation, scope assessment, restoration, idempotent reconciliation, and counsel-reviewed communication routing.
- **SEC-046:** Unresolved retention periods, provider behavior, response targets, and legal duties are represented as explicit release blockers where applicable—not undocumented defaults.

## M0.6 documentation completion

- **SEC-050:** The architecture and product maps link all M0.6 trust/security documents and the AI Delegation Agreement draft.
- **SEC-051:** The agreement draft contains a clear legal-review notice, covers the required delegation topics, and is authored toward at least 10 rendered pages; final page count is verified by its accepted canonical renderer before product use.
- **SEC-052:** Draft agreement language is not described as enforceable, legally sufficient, or approved terms; live acceptance is disabled until professional and product review.
- **SEC-053:** M0.6 creates no application code, dependency manifest, installed package, database schema/migration/object, provider account, background job, deployment file, or infrastructure initialization.
