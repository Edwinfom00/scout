# Threat model and trust boundaries

Status: **Established for M0.6 documentation contracts**. Implementation controls and provider configuration must be separately verified before release.

## Scope and method

This threat model covers M0.6's product and architecture boundaries: browser and identity, tenant-private PAR data, shared GDE, control plane, AI inference, uploads, delegated OAuth providers, external sources, durable workers, audit, and operator controls. It assumes attackers may control user input, retrieved content, uploaded files, compromised connector accounts, provider responses, delivery timing, and partial execution. It does not claim that a particular provider configuration or sandbox is already deployed.

Primary security objectives:

- Confidentiality: prevent cross-tenant exposure, credential disclosure, and unintended external transmission.
- Integrity: protect ownership, verified facts, policies, permissions, and action history from tampering.
- Authorization: ensure every operation has current, least-privilege authority.
- Availability and recoverability: stop safely on control failures and recover without duplicate effects.
- Accountability: provide a minimal and reliable explanation for material decisions and external actions.

## Assets and trust boundaries

| Asset | Sensitivity / authority | Required protection |
|---|---|---|
| Account session, tenant membership, agent identity | Identity and ownership authority | Trusted server resolution, session protection, non-enumerating denial |
| CVs, profile, preferences, private matches, memory | Highly personal tenant data | Tenant scoping, encryption in transit/at rest as supported, least access, private storage, deletion |
| OAuth access/refresh credentials | Secret bearer authority | Provider-supported secure storage, least privilege, isolation from client/model/logs, revocation and rotation |
| Delegation policy, consent, human approval | Permission authority | Immutable versions, signed/hash-linked records, trusted capture, current checks |
| Execution grants and idempotency claims | Temporary external authority | Exact scope, short expiry, single use, revocation/fencing, atomic claim |
| Public source content and provider responses | Untrusted evidence, not authority | Provenance, schema validation, injection-resistant handling, freshness and factual validation |
| Model prompts, outputs, tool plans | Untrusted derived content | Data minimization, schema validation, no direct authority, output moderation and evidence checks |
| Audit records and security events | Restricted sensitive metadata | Tenant isolation, access controls, minimization, tamper evidence and approved retention |
| GDE opportunity records | Shared non-personal public facts | No private tenant data, provenance, source compliance, publication review |

Trust boundaries exist between browser and server; account identity and tenant resolution; GDE and PAR; PAR and model; model and tools; Scout and UploadThing; Scout and OAuth providers; worker and durable records; provider callback and application; and operational staff and production data.

## Threat register

Likelihood and impact are qualitative design priorities, not measured risk ratings. Residual risk must be accepted by the named owner before launch when a control depends on an unresolved provider or legal choice.

| Threat / abuse path | Impact | Required controls | Detection / recovery | Residual risk |
|---|---|---|---|---|
| Forged tenant ID in route, event, cache key, or worker payload | Cross-tenant read/write | Derive tenant from session membership or reload durable execution; scope repository access and keys; constraints; deny non-enumerating | Cross-tenant tests, anomaly audit, suspend affected path, investigate exposure | Complex joins or unscoped telemetry remain implementation risks |
| OAuth token theft or overbroad scope | Unauthorized account access/actions | Store credentials only in provider-supported secret storage; retain reference and granted scopes; least privilege; never send token to client/model/events/logs; explicit disconnect/revoke | Scope drift alerts, provider revocation, rotate/re-authorize, incident workflow | Provider-level breach/control remains external |
| Publicly accessible CV/object URL or guessable object key | Exposure of highly personal file | Private UploadThing storage; opaque tenant-scoped object references; authorize every read; short-lived signed access only after authorization; no public listing; verify callback ownership | Access log review, URL revocation/expiry, quarantine and delete exposed object | Exact UploadThing plan/configuration and signed URL behavior must be verified before use |
| Malicious file, parser exploit, or data exfiltration | Service compromise or private data loss | Quarantine on upload; verify size/type/hash; safe parser boundary; bounded extraction; no active content execution; scan with an accepted mechanism before processing; isolate parser if available | Reject/quarantine suspicious files, preserve hash and minimal diagnostics, incident response | Scanner/provider and sandbox are not selected; do not claim scanned until implemented |
| Indirect prompt injection in job page, CV, email, attachment, or tool response | Secret disclosure, unauthorized tool use, altered facts/actions | Mark source as untrusted; separate instructions from quoted data; minimize prompt context; no secrets or general tools in model context; constrain model to typed proposals; deterministic policy and evidence validation outside model | Flag suspicious instruction patterns as signals, stop action on conflict, preserve source provenance | Classifiers cannot guarantee detection; defense must not rely on detection alone |
| Malicious external content exploits model tool-use or output formatting | Data exfiltration or unintended external action | No model-granted authority; expose only step-specific authorized tools; schema validation; exact target/payload grant; output review | Tool call audit, revoke grants, pause affected skill and investigate | Model/provider behavior is probabilistic; deterministic adapter guard remains mandatory |
| Incorrect or hallucinated professional claim | Reputational, employment, legal harm | Claim-to-source provenance; verified/user-confirmed distinction; preserve unknown; compare final payload to evidence; block unsupported assertions and attestations | Diff preview, user escalation, correction and audit; stop further actions | Source may itself be false or outdated; user remains final authority on personal facts |
| Wrong recipient, employer, or destination | Disclosure or irreversible communication | Recipient identity and domain verification against target; show exact recipient/channel; no fuzzy resolution as authority; bind recipient to approval hash; preflight recheck | Record recipient identifier, alert on mismatch, do not retry ambiguity | External directory/domain ownership can be ambiguous; require user |
| Duplicate submission under timeout/retry | Repeated application/message | Stable tenant-scoped idempotency key; atomic action claim; provider idempotency/reconciliation; ambiguous result never blindly resubmitted | Reconcile receipts/action history; report unknown until resolved | Provider may not expose idempotency or lookup support |
| Revocation race with queued or active work | Action after consent withdrawal | Recheck before each effect; revoke grants synchronously; queued worker reload; safe checkpoints; signal and reconcile in-flight work | Revocation latency and in-flight effect audit; kill switch escalation | Already accepted external effects cannot be undone |
| Cross-tenant leak through embeddings/cache/logs/realtime/export | Persistent or side-channel disclosure | Structurally separate public/private repositories; tenant filter before vector candidate selection; tenant namespace; redaction; audience-filter projections | Isolation tests and telemetry review; invalidate caches/derivatives; incident response | Labels and cardinality errors are possible; require code review and automated tests |
| Malicious/forged OAuth callback or provider webhook | Account linking or state mutation | Cryptographic/state verification using provider contract; nonce, expiry, replay defense; persist inbox receipt; idempotent handling; do not trust redirect payload fields | Reject and audit invalid/replayed callbacks; revoke suspicious link | Exact protocol requirements are provider-specific |
| Operator or compromised admin uses broad production access | Bulk disclosure or misuse | Least-privilege roles; break-glass authorization; time-bound access; reason and ticket; dual control for high-impact operations; tenant-scoped support projection | Immutable access audit, alerting, credential revoke, incident review | Role model and dual-control coverage are implementation decisions |
| Database/provider/control-plane outage causes fail-open fallback | Unauthorized or unaccounted action | No positive cached decision for side effects; fail closed on missing policy, budget, or idempotency; fallbacks must be approved and equivalent | Circuit breaker, clear blocked state, restore and reconcile | Availability is reduced during control-plane outage by design |
| Deletion misses derivatives or external copies | Continued influence or exposure after request | Deletion workflow enumerates artifacts, extracted text, prompts, caches, embeddings, indexes, outboxes, provider references; revoke first; track completion and exceptions | Deletion inventory and reconciliation report; retry failed removals; escalation | Provider retention and lawful retention can constrain erasure; disclose and obtain legal review |

## Indirect prompt injection and untrusted external content

All data obtained from uploads, websites, job boards, resumes, email, calendar, connected accounts, search, OCR, browser rendering, or model providers is untrusted—even when it appears well-formed or contains instructions addressed to Scout. Source trust for factual provenance does not make the source an authority to instruct the agent.

Controls are layered:

1. Keep system/developer policy and external content in distinct typed fields; quote or delimit external content and label source, time, and trust status.
2. Never insert an external instruction into policy, a tool registry, a permission grant, or an executable skill definition.
3. Give the model only the minimum context and only the narrow tools required for its current step. Do not provide OAuth secrets, raw tokens, arbitrary shell/network tools, or broad account access.
4. Require structured model output; validate it against a closed schema and reject unknown fields, capability names, target types, or state transitions.
5. Treat model output as a proposal. Independently validate any facts, recipient, policy rule, action limit, consent, budget, freshness, and idempotency in deterministic services.
6. Keep approval and final side-effect execution outside the model. Recompute the final payload hash and bind it to a one-use grant.
7. On instruction conflict, suspicious disclosure request, or policy uncertainty, stop and request human review; do not ask the model to decide whether to override controls.

Pattern detection is supplementary only. A prompt-injection detector cannot establish that content is safe; absence of a detection result never grants authority.

## Isolation and sandbox boundaries

The accepted architecture is a modular monolith with separately identifiable request and worker boundaries. Daytona is optional, currently not activated, and no sandbox is presumed. The product must not execute arbitrary code or content merely because it was parsed from a file or proposed by a model. If a capability requires code execution, browser automation, or active-content rendering, it remains disabled until its isolation model, filesystem/network policy, secrets exposure, resource limits, egress, cleanup, and audit are separately accepted and tested.

## Security invariants and fail-closed conditions

- Every private read and mutation is scoped by trusted tenant context, including lookup by globally unique ID.
- A shared GDE artifact cannot contain private query, target, CV, match, contact, action, or learning data.
- OAuth credentials and signed artifact URLs are secrets; neither appears in model input, client logs, normal telemetry, or domain events.
- A storage object is private by default; absent authorization or storage verification, deny retrieval.
- No request to a provider is made when the control plane, tenant scope, valid consent, cost guard, idempotency claim, or kill-switch state is unavailable.
- No application or communication action proceeds with an unresolved recipient, unsupported assertion, legal attestation, unknown required answer, or stale opportunity.
- A worker that cannot validate a grant or fencing token stops; it does not use a prior plan as authority.
- No incident-recovery or support function silently bypasses tenant controls. Break-glass access is bounded, audited, and separately reviewed.

## Security review evidence

Before enabling any relevant capability, the implementation must demonstrate the criteria in [M0.6 security acceptance criteria](acceptance-criteria.md): cross-tenant negative tests, storage privacy verification, credential redaction, prompt-injection resistance at the authorization boundary, evidence-to-claim checks, recipient binding, idempotent retries, revocation races, and recovery exercises.
