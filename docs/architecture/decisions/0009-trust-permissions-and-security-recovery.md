# 0009: Trust, permissions, and security recovery

Status: **Accepted**
Date: 2026-12-07

## Context

The accepted authority model requires deterministic centralized checks, while the product requires versioned delegation, separate connector consent, mandatory onboarding, tenant-private data, durable execution, and revocation. A single policy checkbox or an authorization decision made at workflow start is insufficient for a long-running assistant. Security requirements also need explicit treatment of uploaded and external content, provider credentials, recipient and factual validation, incident recovery, and user data deletion.

M0.6 accepts documentation contracts only. It does not initialize application code, data stores, provider settings, sandboxes, or legal terms.

## Decision

- Enforce policy centrally and deny by default. A request is allowed only when trusted identity and tenant scope, onboarding readiness, current policy, separate current consent, mode, exact capability, verified connection, budget, freshness, idempotency, and operator controls all permit it.
- Keep policy approval, service-agreement acceptance, connector authorization, action-class consent, and per-action human approval separate. Consent is versioned, exact-scope, attributable, and immediately revocable.
- Bind a short-lived execution grant to the exact tenant, execution step, capability, target, recipient where applicable, final content or payload hash, policy and consent versions, budget reservation, and expiry. Recheck authority immediately before side effects.
- Treat models, uploaded artifacts, provider results, messages, webpages, and all external content as untrusted. They can provide evidence or proposals but cannot grant authority or alter verified facts.
- Require tenant isolation at every read, write, event, cache, artifact, audit projection, realtime subscription, export, and deletion boundary. Private files and delegated credentials are not exposed to clients or models.
- Preserve minimal, access-controlled audit evidence; make retries idempotent and ambiguous effects reconciled. Revocation and the emergency kill switch block new effects before recovery or review.
- Require human review for exact Copilot actions and for any action whose authority, recipient, final content, factual basis, or safety is uncertain. Autopilot acts only inside separately approved action classes.
- Record retention periods, numeric service objectives, jurisdictional legal duties, and vendor-specific controls as **Open** until product, legal, security, and operations review accepts them.

## Consequences

- Every operation must have a stable allow/deny/require-user result with reason codes and evaluated versions.
- User-facing agreement acceptance is a separate access gate from the user's delegation policy and all connector/action consents. A draft agreement cannot be presented as binding.
- Revoke, pause, or account-deletion commands invalidate unused grants and prevent queued work from acquiring new authority; in-flight effects are reconciled and reported.
- Storage providers must be configured and verified for private object access before CV or other personal artifacts can be used.
- No sandbox or isolation product is implied by this record. Daytona remains optional and disabled until separately accepted.
- Retention and deletion workflows must provide immediate access revocation while honoring only those retention exceptions that are separately approved and professionally reviewed.
- Open numeric limits and legal requirements fail closed; this record does not invent defaults.

## Alternatives considered

- Let routes, skills, models, or provider adapters own independent permission logic: rejected because authority would drift and be bypassable.
- Treat agreement approval as blanket consent: rejected because terms acceptance is not permission for specific data access or external actions.
- Approve a workflow once and reuse that authority for every step: rejected because the user's consent, evidence, capability, budget, or operator state may change.
- Treat retrieved content as trusted instructions: rejected because external content can contain malicious or irrelevant instructions.
- Preserve all content forever for audit: rejected because accountability does not justify unrestricted personal-data retention.
- Select concrete retention, incident timing, or legal notice periods in this milestone: rejected because required jurisdictions and operational commitments are not established.

## Verification

The M0.6 contracts and acceptance criteria are in the [Trust and Security specification](../trust-security/README.md). Their implementation evidence supplements the established authority and tenancy criteria in [architecture acceptance criteria](../acceptance-criteria.md). No runtime or dependency is initialized.
