# Product documentation

Status: **Established for M0.1**, amended by M0.6, M0.7, and M0.10, except items explicitly marked **Proposed** or **Open**.

Scout is a free-first autonomous career agent. Each user has one persistent, proactive, specialized agent with a customizable persona. It builds trusted career context, discovers and ranks opportunities, helps users act, and can execute approved work within explicit policy, consent, budget, and cost boundaries.

## M0.1 map

| Document | Source of truth for |
|---|---|
| [Vision](vision.md) | Product purpose, principles, actors, and outcomes |
| [Requirements](requirements.md) | Functional and quality requirements |
| [User journeys](user-journeys.md) | End-to-end user flows and gates |
| [Feature catalog](feature-catalog.md) | Capability boundaries and ownership |
| [Business rules](business-rules.md) | Product invariants and permission rules |
| [AI delegation policy](ai-delegation-policy.md) | Required per-user policy artifact and approval model |
| [AI Delegation Agreement draft](ai-delegation-agreement-draft.md) | Long-form user-facing delegation agreement draft, exported from the registered version in `src/modules/consent/`; requires professional review before use |
| [Base privacy notice draft](base-privacy-notice-draft.md) | Base privacy notice shown in onboarding stage 0, exported from the registered version in `src/modules/consent/`; requires professional review before use (DEC-036) |
| [AI processing notice draft](ai-processing-notice-draft.md) | AI processing notice shown in onboarding stage 1, exported from the registered version in `src/modules/consent/`; requires DeepSeek review and professional review before use (DEC-021, DEC-022) |
| [Agreement review checklist](ai-delegation-agreement-review-checklist.md) | Internal checklist that must pass before an agreement version is published |
| [MVP scope](mvp-scope.md) | Included, conditional, and deferred capabilities |
| [Non-goals](non-goals.md) | Explicit exclusions |
| [Acceptance criteria](acceptance-criteria.md) | Verifiable MVP outcomes |
| [Brand](brand.md) | Name styling, logo mark, colors, and icon assets |

Technical choices belong in [architecture decision records](../architecture/decisions/README.md). Quota, metering, cost-control, entitlement, and future billing mechanics for the budget and free-first rules are specified in [economics and resource management](../architecture/economics/README.md). Connected tools, LinkedIn gating, uploads, and verified provider constraints are specified in [integrations](../architecture/integrations/README.md). Agent persona, onboarding experience, conversation, proactivity, presence, memory transparency, and notifications are specified in [agent identity and experience](../architecture/agent-experience/README.md) (M0.10). The validated stack is [ADR 0001](../architecture/decisions/0001-validated-application-stack.md). Milestone status is in the [roadmap](../roadmap.md).

## Decision discipline

- **Confirmed** statements are binding M0.1 product decisions.
- **Proposed** defaults are implementation candidates and require later acceptance.
- **Open** items must not be silently resolved by an implementing agent.


