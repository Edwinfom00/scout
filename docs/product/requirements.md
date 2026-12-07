# Product requirements

Status: **Confirmed**, unless marked otherwise.

## Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | Require onboarding before any operational workspace is available. |
| FR-002 | Build a structured professional profile and validate completeness, consistency, and evidence. |
| FR-003 | Accept CV uploads, extract structured facts, preserve the source file, flag conflicts, and require resolution of blocking issues. |
| FR-004 | Let users define target roles, skills, seniority, employment preferences, compensation expectations, and exclusions. |
| FR-005 | Provide MapLibre-based geographic targeting for places, regions, radii, remote preferences, and inclusion or exclusion areas. |
| FR-006 | Connect user-authorized tools through Composio and expose connection health, scope, and revocation. |
| FR-007 | Provide customizable, previewable communication templates with variables and channel or purpose variants. |
| FR-008 | Support Discovery, Copilot, and Autopilot modes with distinct authority boundaries. |
| FR-009 | Discover jobs native-first, record provenance and freshness, and use external search only as fallback. |
| FR-010 | Maintain a shared, deduplicated opportunity index without sharing user-specific data. |
| FR-011 | Persist profile intelligence, preferences, interactions, outcomes, source reliability, and user corrections across sessions. |
| FR-012 | Learn incrementally from explicit feedback and observed outcomes without rewriting verified facts or permissions. |
| FR-013 | Represent reusable agent skills with version, inputs, outputs, permissions, cost class, and audit behavior. |
| FR-014 | Execute approved background work durably with checkpoints, retries, idempotency, pause, resume, cancellation, and visible status. |
| FR-015 | Obtain explicit, revocable consent before reading from or acting through connected tools. |
| FR-016 | Generate and require approval of a comprehensive per-user AI delegation policy of at least ten rendered pages during onboarding. |
| FR-017 | Enforce a maximum five-hour autonomous execution budget per user per week. |
| FR-018 | Enforce internal cost controls before and during AI, search, connector, upload, and durable-execution work. |
| FR-019 | Keep LinkedIn capabilities disabled until the specific intended operations are verified. |
| FR-020 | Provide an audit trail for policy changes, consent changes, external actions, budget use, failures, retries, and user interventions. |
| FR-021 | Require affirmative acceptance of the current professionally reviewed AI Delegation Agreement before operational workspace activation, separate from policy approval and connector/action consent. |
| FR-022 | Provide one persistent, proactive, specialized career agent per user; decline and redirect requests outside the career domain. |
| FR-023 | Let users customize the agent's name, avatar, accent color, personality, conversation language, and introduction, as versioned presentation independent of the AI model. |
| FR-024 | Record a separate, revocable AI processing consent naming inference providers, processing locations, data classes, and purposes before any tenant-private inference. |
| FR-025 | Generate a CV from verified or user-confirmed profile facts only, for user review and approval as a valid CV version. |
| FR-026 | Provide an interactive MapLibre globe for geographic targeting, with an equivalent non-map path. |
| FR-027 | Activate the agent through a visible activation sequence that follows server-side readiness. |
| FR-028 | Provide conversation with the agent, with continuity across sessions built from durable memory and activity. |
| FR-029 | Surface proactive recommendations with reasons, evidence, freshness, and dismiss or snooze feedback. |
| FR-030 | Show realtime agent presence derived from committed activity, and an inspectable view of what the agent knows. |
| FR-031 | Notify users of control events, required interventions, outcomes, and recommendations through an in-app inbox and realtime stream. |

## Quality and safety requirements

| ID | Requirement |
|---|---|
| QR-001 | Never fabricate professional claims, qualifications, application answers, or opportunity details. |
| QR-002 | Show source, retrieval time, and verification state for discovered opportunities. |
| QR-003 | Prevent duplicate messages, applications, and durable jobs through idempotency keys and action history. |
| QR-004 | Keep personal career data and private interaction history isolated per user. |
| QR-005 | Encrypt secrets and delegated credentials using provider-supported secure storage; never expose them to the client or model unnecessarily. |
| QR-006 | Make long-running work observable and recoverable after browser, server, or provider interruption. |
| QR-007 | Apply least-privilege connector scopes and allow immediate revocation. |
| QR-008 | Explain why an opportunity was recommended and which profile facts influenced the match. |
| QR-009 | Allow users to inspect, correct, export, and delete persisted personal intelligence. |
| QR-010 | Degrade safely when a model, source, connector, or fallback provider is unavailable. |
| QR-011 | Agent personality and persona never influence permissions, policy, escalation, budget, ranking, notification timing, or required disclosures. |
| QR-012 | Conversation never approves an external action, elevates mode, or broadens consent by free text; approvals use an explicit control bound to the exact content. |
| QR-013 | Immersive elements (globe, motion, avatar) have accessible and reduced-motion equivalents with identical outcomes. |
| QR-014 | Presence and notifications reflect only committed state; Scout never shows activity or success that has not occurred. |

## Proposed defaults

- English is the launch language.
- One personal workspace belongs to one authenticated user.
- Email and calendar are the first connected-tool categories.
- Policy and profile exports use PDF plus a machine-readable representation.

## Open requirements

- Initial native job sources and external search fallbacks.
- Initial Composio connector list and connector-specific scopes.
- Retention and deletion periods.
- Accessibility, browser-support, and geographic coverage targets.
- Monetary caps and model fallback behavior behind internal cost controls.
- Supported agent conversation languages and the product default language.
- Out-of-app notification channels, frequency caps, and quiet hours.
- Whether declining AI processing consent can still reach activation.
- Disclosure of AI assistance to recipients of user communications.

M0.10 detail for FR-022 to FR-031 and QR-011 to QR-014 is in [agent identity and experience](../architecture/agent-experience/README.md).

