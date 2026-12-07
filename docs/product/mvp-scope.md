# MVP scope

Status: **Confirmed baseline**, with sequencing marked **Proposed**.

## Included

- Mandatory authenticated onboarding, including AI processing consent, agent personalization, and an activation sequence.
- One persistent, proactive, specialized career agent with a customizable persona independent of the model.
- Structured, validated professional profile.
- CV upload, extraction, validation, conflict resolution, and version selection, plus CV generation from verified profile facts.
- Role, employment, compensation, exclusion, and MapLibre geographic targeting on an interactive globe with an equivalent non-map path.
- Optional connected tools through Composio with scoped consent and revocation.
- Customizable communication templates.
- Required ten-page-or-longer per-user AI delegation policy and approval.
- Discovery, Copilot, and bounded Autopilot modes.
- Native-first job discovery, canonical opportunity ingestion, provenance, freshness, and deduplication.
- Shared opportunity index with private personal matching and activity.
- Persistent intelligence and reversible incremental learning.
- Versioned reusable skills.
- Durable, observable execution through Trigger.dev.
- Five-hour weekly autonomous execution budget and internal cost controls.
- Audit history for policy, consent, budget, execution, and external actions.
- User controls to pause, revoke, correct, export, and delete personal data.
- Conversation with contextual continuity, proactive recommendations, realtime presence, memory transparency, in-app notifications, and human intervention.

## Conditional

- External search providers are enabled only as approved fallbacks.
- LinkedIn capabilities are enabled one operation at a time only after verification.
- Daytona may be evaluated for isolated execution but is not required.
- A connector appears only after its scopes, failure modes, and consent UX are documented.
- Out-of-app notification channels are enabled only after a provider and payload policy are accepted.
- Additional conversation languages are enabled only after the supported set is accepted.

## Proposed delivery slices

1. Identity, onboarding (AI consent, persona, globe, activation), profile, CV, targets, and geography.
2. Opportunity index, native discovery, matching, and Discovery mode.
3. Templates, connected tools, Copilot, consent, audit, conversation, and notifications.
4. Delegation policy, skills, durable execution, budgets, and Autopilot.
5. Learning, recovery, exports, and operational hardening.

Each slice must preserve the final module boundaries; temporary shortcuts must not bypass consent, provenance, or durable execution rules.

## MVP release gate

The MVP is not complete until all criteria in [acceptance criteria](acceptance-criteria.md) pass for at least one verified native source and one connected-tool action. LinkedIn is not required for MVP release.

