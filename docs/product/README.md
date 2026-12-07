# Product documentation

Status: **Established for M0.1**, except items explicitly marked **Proposed** or **Open**.

Scout is a free-first autonomous career agent. It builds trusted career context, discovers and ranks opportunities, helps users act, and can execute approved work within explicit policy, consent, budget, and cost boundaries.

## M0.1 map

| Document | Source of truth for |
|---|---|
| [Vision](vision.md) | Product purpose, principles, actors, and outcomes |
| [Requirements](requirements.md) | Functional and quality requirements |
| [User journeys](user-journeys.md) | End-to-end user flows and gates |
| [Feature catalog](feature-catalog.md) | Capability boundaries and ownership |
| [Business rules](business-rules.md) | Product invariants and permission rules |
| [AI delegation policy](ai-delegation-policy.md) | Required per-user policy artifact and approval model |
| [AI Delegation Agreement draft](ai-delegation-agreement-draft.md) | Long-form user-facing delegation agreement draft; requires professional review before use |
| [MVP scope](mvp-scope.md) | Included, conditional, and deferred capabilities |
| [Non-goals](non-goals.md) | Explicit exclusions |
| [Acceptance criteria](acceptance-criteria.md) | Verifiable MVP outcomes |

Technical choices belong in [architecture decision records](../architecture/decisions/README.md). Quota, metering, cost-control, entitlement, and future billing mechanics for the budget and free-first rules are specified in [economics and resource management](../architecture/economics/README.md). Connected tools, LinkedIn gating, uploads, and verified provider constraints are specified in [integrations](../architecture/integrations/README.md). The validated stack is [ADR 0001](../architecture/decisions/0001-validated-application-stack.md).

## Decision discipline

- **Confirmed** statements are binding M0.1 product decisions.
- **Proposed** defaults are implementation candidates and require later acceptance.
- **Open** items must not be silently resolved by an implementing agent.


