# Trust and security

Status: **Established for M0.6 documentation contracts**. Implementation behavior, provider configuration, retention durations, legal terms, and numeric security objectives remain **Open** unless separately accepted.

M0.6 refines the accepted centralized-authority and tenant-isolation decisions. It does not initialize application code, dependencies, storage, providers, jobs, or infrastructure. The [AI Delegation Agreement](../../product/ai-delegation-agreement-draft.md) is a draft and is not approved for binding use.

## Map

| Document | Source of truth for |
|---|---|
| [Policy, permissions, and human approval](policy-and-approval.md) | Deny-by-default decision inputs, permission matrix, consent versions, onboarding gates, approval binding, revocation, kill switch |
| [Threat model and trust boundaries](threat-model.md) | Assets, adversaries, abuse paths, controls, residual risks, and security invariants |
| [Data lifecycle and incident recovery](data-lifecycle-and-incident-response.md) | Audit evidence, retention decisions, memory/account deletion, incident containment, recovery and failure cases |
| [M0.6 security acceptance criteria](acceptance-criteria.md) | Verifiable evidence required before implementation and release |
| [ADR 0009](../decisions/0009-trust-permissions-and-security-recovery.md) | Accepted architectural security and authority decisions |

Read this with [centralized authority enforcement](../decisions/0005-deterministic-centralized-authority-enforcement.md), [tenant isolation](../decisions/0003-persistent-agent-identity-and-tenant-isolation.md), [data and tenancy](../data-and-tenancy.md), and [messaging and execution](../messaging-and-execution.md). Those documents remain authoritative for their shared contracts; this M0.6 specification adds security detail without replacing them.

## Security invariants

1. **Deny by default.** Missing, stale, contradictory, unverifiable, or unavailable policy inputs cannot authorize access or side effects.
2. **Trusted ownership.** Tenant and agent scope come only from authenticated membership or a durable trusted execution record, never caller payloads.
3. **Least privilege.** Each permission is bounded by purpose, operation, resource, mode, action class, and lifetime. No permission is inferred from another.
4. **Current authority.** Each read and side effect checks current policy and consent. Side-effect grants are short-lived and exact-scope.
5. **Revocation wins.** Revocation, policy narrowing, mode reduction, connection loss, deletion, or kill switch prevents new effects and invalidates unused grants.
6. **Untrusted content stays data.** Model output and external content cannot change policy, consent, ownership, verified facts, or execution state.
7. **No silent uncertainty.** Unknown facts, uncertain recipients, ambiguous provider outcomes, and unresolved safety checks are blocked or routed to a person.
8. **Private by construction.** Personal records, uploaded artifacts, OAuth credentials, prompts, and private audit details cannot enter GDE, public object access, client payloads, or unrelated tenant contexts.
9. **Recoverable evidence.** Security decisions and external effects are attributable and explainable with minimized, tenant-scoped audit records.
10. **Deletion is authoritative.** A deletion request blocks retrieval and authority immediately; physical removal and legally approved exceptions follow the accepted retention policy.

## Status and open decisions

- **Established:** centralized deterministic policy; isolated tenants; separately approved policy and connector/action consent; exact per-action approval in Copilot; action-class consent in Autopilot; idempotent side effects; no fabricated facts; no model-granted authority.
- **Proposed:** use a canonical PDF export, accessible approval UX, and a 4,000-word minimum for the 10+ page agreement. The 10+ rendered-page requirement itself is confirmed by M0.1.
- **Open:** retention durations, legal hold and statutory exceptions, jurisdictional notice duties, exact grant TTLs, numeric incident response objectives, identity recovery methods, connector catalog, malware scanning provider, and sandbox selection.

Unresolved choices must be represented explicitly and fail closed where they affect safety. An accepted architecture decision does not itself authorize initialization; only M0.6 documentation is in scope here.
