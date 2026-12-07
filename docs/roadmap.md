# Roadmap

Status: **Established** for completed milestones. Future milestones are **Proposed** and not authorized. Created in M0.10; no roadmap document existed before.

A milestone authorizes only the work it names. Completing M0 does not authorize implementation; M1 requires an explicit request.

## M0: Definition

M0 defines Scout in documentation and accepted decision records. It adds no application code, dependency, provider account, database object, job, deployment, or infrastructure.

| Milestone | Scope | Primary sources | Decision records | Status |
|---|---|---|---|---|
| M0.1 | Product baseline, requirements, journeys, rules, delegation policy, MVP scope, validated stack | [Product](product/README.md) | [0001](architecture/decisions/0001-validated-application-stack.md) | Complete |
| M0.2 | System boundaries, modules, tenancy, messaging and execution, providers and deployment, conventions | [Architecture](architecture/README.md) | 0002–0006 | Complete |
| M0.3 | Persistent intelligence | [Intelligence](architecture/intelligence/README.md) | [0007](architecture/decisions/0007-persistent-intelligence-and-context-compilation.md) | Complete |
| M0.4 | Discovery infrastructure | [Discovery](architecture/discovery/README.md) | None (see readiness review C3) | Complete, decision record missing |
| M0.5 | Agent runtime and missions | [Agent runtime](architecture/agent-runtime.md) | [0008](architecture/decisions/0008-persistent-agent-runtime-and-missions.md) | Complete |
| M0.6 | Trust and security | [Trust and security](architecture/trust-security/README.md) | [0009](architecture/decisions/0009-trust-permissions-and-security-recovery.md) | Complete |
| M0.7 | Economics and resource management | [Economics](architecture/economics/README.md) | [0010](architecture/decisions/0010-economics-quotas-and-resource-governance.md) | Complete |
| M0.8 | Integrations | [Integrations](architecture/integrations/README.md) | [0011](architecture/decisions/0011-provider-agnostic-integration-architecture.md) | Complete |
| M0.9 | Not defined in the repository | None | None | **Open** (see readiness review C1) |
| M0.10 | Agent identity and experience | [Agent experience](architecture/agent-experience/README.md) | [0012](architecture/decisions/0012-agent-identity-persona-and-experience.md) | Complete |

## M0 exit gate

M0 closes when all of the following hold. Current state is in the [M0 readiness review](m0-readiness-review.md).

1. Every M0 milestone is complete or explicitly withdrawn; M0.9 is resolved.
2. Every contradiction in the readiness review is resolved or recorded as an accepted decision.
3. Every **Open** item needed by the first implementation slice is accepted, or the dependent capability is explicitly deferred and disabled.
4. Every implementation blocker has a named owner and a resolution path.
5. The decision records cover every selected dependency.

**Current state: M0 is not ready to close.** See the readiness review.

## M1 and later (Proposed, not authorized)

The [MVP scope](product/mvp-scope.md) proposes five delivery slices. Each requires an explicit milestone request and must preserve the final module boundaries.

| Slice | Content | Gated by |
|---|---|---|
| 1 | Identity, onboarding (including AI consent, persona, globe), profile, CV, targets, geography | Private storage, private inference review, tile source, agreement review, development tooling decisions |
| 2 | Opportunity index, native discovery, matching, Discovery mode, recommendations | Native source catalog, source approvals, numeric limits |
| 3 | Templates, connected tools, Copilot, consent, audit, conversation, notifications | Connector selection, OAuth client ownership, intent registry, notification channels |
| 4 | Delegation policy, skills, durable execution, budgets, Autopilot | Always-confirm list, reset semantics, numeric thresholds |
| 5 | Learning, recovery, exports, operational hardening | Retention schedule, incident objectives |

The first implementation milestone must also define repository tooling, package manager, test strategy, and quality gates, which are **Open** in M0.
