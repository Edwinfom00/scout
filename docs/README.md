# Scout documentation

This directory is Scout's canonical, English-language documentation set. It is organized by concern so an agent can load only the context needed for a task.

## Status vocabulary

Every decision-bearing document must label claims with one of these statuses:

- **Established**: verified and binding for Scout.
- **Proposed**: recommended but not yet accepted or implemented.
- **Open**: requires a product or technical decision.
- **Superseded**: retained for history and linked to its replacement.

Absence of a decision is not permission to choose a stack, dependency, service, or infrastructure component. Unresolved decisions are tracked in the [decision register](decision-register.md).

## Map

| Area | Purpose | Start here |
|---|---|---|
| Architecture | System boundaries, modules, data ownership, execution, providers, deployment, and conventions | [Architecture documentation](architecture/README.md) |
| Decisions | Accepted and rejected architectural choices with rationale | [Decision records](architecture/decisions/README.md) |
| Product | Scope, actors, capabilities, language, and domain glossary | [Product documentation](product/README.md) |
| Development | Exact setup, verification, and delivery commands | [Development documentation](development/README.md) |
| Roadmap | Milestone tracker: M0 status, M0 exit gate, and M1–M6 entry decisions and measurable exit gates | [Roadmap](roadmap.md) |
| Decision register | Every Open or Proposed decision with owner and the milestone it blocks | [Decision register](decision-register.md) |
| M0 readiness | Final M0 audit: findings and resolutions, verification by area, blockers, M1 readiness | [M0 readiness review](m0-readiness-review.md) |

## Maintenance rules

- Prefer one authoritative document and links over duplicated guidance.
- State current behavior separately from future intent.
- Include exact paths, commands, ownership boundaries, and acceptance checks when known.
- Update documentation in the same change that alters a documented boundary or decision.
- Keep investigations and temporary notes out of the canonical set unless they resolve into a decision.

