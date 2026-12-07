# Feature catalog

Status: **Confirmed capability boundaries**. Exact module names are **Proposed** until implementation architecture is accepted.

| Capability | Owns | Does not own |
|---|---|---|
| Onboarding | Journey version, stage progress, gate state, readiness checks | Profile validation algorithms, connector credentials, or the activation animation |
| Agent persona | Versioned name, avatar, accent color, personality preset, conversation language, introduction | Identity, memory, authority, or model selection |
| Conversation | Agent sessions, turns, context anchors, conversation-originated command proposals, intent registry, presence projection | Approval decisions or any owner's state |
| Notifications | Notification records, inbox, per-class preferences, channel delivery | Authority or the facts it reports |
| Identity | Account, session, and personal workspace association | Career claims or third-party authorization scopes |
| Professional profile | Structured history, skills, goals, evidence, validation state | Original uploaded files |
| CVs and files | Uploads, extraction jobs, versions, source artifacts, CV validation | Opportunity matching policy |
| Targeting | Roles, seniority, work modes, compensation, exclusions | Geographic geometry |
| Geography | MapLibre interaction, places, radii, polygons, remote and relocation rules | Job-source retrieval |
| Connections | Composio accounts, scopes, health, consent links, revocation | Product-level permission decisions |
| Templates | Versioned communication content, variables, preview, mode eligibility | Sending messages |
| Discovery | Source planning, native-first retrieval, fallback invocation, refresh | Personal ranking storage |
| Opportunity index | Canonical jobs, source records, deduplication, freshness, provenance | Personal notes, matches, or application history |
| Matching | Private scores, explanations, concerns, recommendations | Shared canonical opportunity facts |
| Intelligence | Persisted facts, preferences, signals, outcomes, corrections, provenance | Consent or policy authority |
| Skills | Versioned reusable operations, required permissions, inputs, outputs, cost and safety class | Scheduling or user policy |
| Delegation | Modes, policy versions, approval, action-class permissions, escalation rules | Connector token storage |
| Execution | Trigger.dev jobs, checkpoints, retries, cancellation, idempotency, audit linkage | Granting authority |
| Budget and cost | Weekly execution accounting, forecasts, limits, provider spend controls | Product billing |
| Audit | Immutable event records and user-readable activity history | Canonical business data |

AI processing consent is a Consent-owned record kind added in M0.10. Generated CVs belong to CVs and files. See [agent identity and experience](../architecture/agent-experience/README.md).

## Mode catalog

| Mode | May discover and rank | May draft | May perform external actions |
|---|---:|---:|---:|
| Discovery | Yes | Only explanatory summaries | No |
| Copilot | Yes | Yes | Only after approval of the exact action |
| Autopilot | Yes | Yes | Only pre-approved action classes within current policy, consent, and budget |

Mode changes never retroactively authorize queued work. Every task rechecks authority at execution time.

## Shared versus private data

Shared: normalized company and opportunity facts, source URLs, retrieval timestamps, deduplication keys, and aggregate source health that cannot identify a user.

Private: profile and CV data, targets, geometry, matches, notes, tool connections, templates, policy, consent, actions, outcomes, learned signals, and budget usage.

