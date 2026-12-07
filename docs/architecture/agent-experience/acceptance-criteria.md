# M0.10 agent identity and experience acceptance criteria

Status: **Established**. These criteria constrain later implementation and release. They supplement [architecture acceptance criteria](../acceptance-criteria.md) and [product acceptance criteria](../../product/acceptance-criteria.md).

## Identity and persona

- **AXP-001:** Editing the persona, resetting it, or changing the model leaves `agent_id`, missions, memory, policy, consent, and budget unchanged.
- **AXP-002:** Persona fields are validated server-side against closed catalogs (avatar, palette, preset, language, introduction template); free-text personality instructions are rejected.
- **AXP-003:** Persona name and other user-entered persona text never appear in an instruction position of a model request; injection test cases cannot alter behavior.
- **AXP-004:** For a fixed set of inputs, every policy, readiness, budget, ranking, recommendation-selection, notification-scheduling, and escalation decision is identical across every persona preset and field value (metamorphic test).
- **AXP-005:** Every preset version passes factual-parity and required-disclosure retention evaluation against the default preset before release.
- **AXP-006:** The introduction states that Scout is an AI agent, lists only currently enabled capabilities, and names the stop control; a stylistic rewrite missing any required statement is rejected.
- **AXP-007:** No external communication carries the agent's display name or avatar as sender or signature.
- **AXP-008:** Out-of-scope requests receive a decline and redirect; no general-purpose tool is reachable from conversation.

## Onboarding

- **AXP-010:** Operational access is denied until every gate in the onboarding stage table is proven from owner-committed state; client claims are ignored.
- **AXP-011:** AI processing consent is a separate versioned record naming providers, locations, data classes, and purposes; without it, tenant-private inference is denied.
- **AXP-012:** The AI consent notice cannot name a provider whose data-processing review is not accepted for the disclosed data classes.
- **AXP-013:** A generated CV contains only claims linked to verified or user-confirmed profile facts; a model proposal that adds, inflates, or alters a claim is rejected; the approved version is immutable and hashed.
- **AXP-014:** Every globe interaction has a non-map equivalent producing the same `GeographicTarget.v1`; onboarding completes with the globe unavailable.
- **AXP-015:** Onboarding progress survives logout and device change and resumes at the first incomplete stage; an upstream change marks dependent stages `invalidated`.
- **AXP-016:** The activation sequence plays only after `AgentActivated.v1` is committed; skipping it changes no state; activation starts no external action.
- **AXP-017:** Reduced-motion and screen-reader users can complete every stage with identical outcomes; no consent or legal content is presented only inside animation.

## Conversation and proactivity

- **AXP-020:** Every state-changing request from conversation becomes a typed command proposal that requires an explicit interface control bound to its ID and hash; free-text affirmation never approves.
- **AXP-021:** Conversation cannot raise mode, broaden consent, approve policy, or raise a limit.
- **AXP-022:** The stop and pause control works without a model and denies new grants synchronously.
- **AXP-023:** Agent statements about the user, opportunities, or activity cite owner-query provenance; claims of taken actions match committed outcomes.
- **AXP-024:** The since-you-were-away briefing is reproducible from committed projections and is available when inference is not.
- **AXP-025:** Conversation-derived preferences are proposals until confirmed, and cannot change consent, policy, scope, mode, or budget.
- **AXP-026:** Interactive conversation does not consume autonomous seconds; background work started from conversation does.
- **AXP-027:** Each recommendation has reason codes, evidence, freshness, and a `dedupeKey`; a dismissed recommendation does not reappear without material evidence change.
- **AXP-028:** Missing frequency, quiet-hours, or channel configuration disables the affected proactive delivery instead of defaulting to unlimited.

## Notifications, presence, and transparency

- **AXP-030:** `control` and pending `intervention` notifications cannot be muted; every notification is a projection of a committed fact and is deduplicated.
- **AXP-031:** Out-of-app channels, when accepted, carry no sensitive content and no one-click approval.
- **AXP-032:** Presence state is a deterministic function of committed projections with the documented priority; it never shows `working` without a committed running execution or success before a committed terminal outcome.
- **AXP-033:** Every presence state has a text label and accessible announcement; color and motion are not the only carriers.
- **AXP-034:** The memory view labels verified facts, preferences, feedback, outcomes, and inferences distinctly, shows provenance, and supports correct and delete with visible downstream invalidation.
- **AXP-035:** Persona, consent, policy, and budget never appear as memory items.
- **AXP-036:** Pending interventions never auto-resolve to approval, regardless of expiry configuration.
- **AXP-037:** Presence, notification, and conversation channels pass cross-tenant subscription and replay tests (ARC-012).

## Documentation-only gate

- **AXP-040:** M0.10 adds documentation only: no application code, dependency manifest, installed package, provider account, notification provider, tile source, database object, job, deployment, or infrastructure.
