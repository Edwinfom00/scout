# 0046: Interim workspace overview, profile sidebar and activity feed

Status: **Accepted** (interim; to be replaced). The Opportunities card was replaced by the Matching preview in [ADR 0049](0049-opportunities-interface.md); the activity feed and agent card remain interim
Date: 2026-12-14

## Context

After activation ([ADR 0045](0045-readiness-and-agent-activation.md)) the user lands on `/overview`, which was empty. Discovery, Opportunity Index, Matching, Execution, and Notifications do not exist, so Scout has no opportunity, mission, or agent activity to show. BR-080 and QR-014 forbid showing activity or success that has not occurred. On 2026-12-14 the user asked for a LinkedIn-style overview built from the data entered during onboarding, to be kept as is for now and replaced by the appropriate views later.

## Decision

| Concern | Choice |
|---|---|
| Owner | New presentation module `src/modules/workspace/`. It owns no records and no table. It composes public queries from Identity, Onboarding (`getAutonomyInputs`), Agent Persona, Consent, Delegation, and Connections through one request-scoped loader (`React.cache`) shared by both columns |
| Left column | Profile card (account avatar, name, profile headline, current experience and its location), Search focus card (target roles and places by priority, work arrangements, skill count), and Agent card (persona name, avatar and accent, agent state, delegation mode). Persona fields are display only |
| Agent state label | `ready` is shown as **Active**. This is interim: it will follow the agent lifecycle and presence projection once pause, resume, missions, and presence exist ([presence](../agent-experience/presence-transparency-and-intervention.md)) |
| Middle column | An Opportunities card stating that discovery is not available yet (**replaced** by the Matching preview in [ADR 0049](0049-opportunities-interface.md)), then an activity feed of committed onboarding records, newest first, each with its real timestamp: agent activation, agreement acceptance, policy approval, mode selection, connected tools, resume approval, geography, career objectives, profile, persona, AI consent decision, and privacy notice. Only activation is authored by the agent; every other entry is authored by the user. Nothing is inferred or simulated |
| Tool connections | The right column's Connected tools card ends with a Connect a tool row that opens a modal in the profile-entry dialog pattern. The modal reuses Onboarding's stage-7 connection flow (`ToolConnectionsBrowser`, `ToolConnectionCard`, and the stage actions), so access choice, the Composio authorization, verification, and disconnect stay in one place. Composio returns to `/overview?tools=connect`, which reopens the modal so a pending connection is verified |
| Localization | Copy under `workspace.overview.sidebar` and `workspace.overview.feed` in English and French |

## Consequences

- The overview is truthful but temporary. When Matching ships recommendations (FR-029), Audit ships the user-readable activity history, and presence exists (FR-030), the feed and agent card are replaced by those owner projections; the Workspace module then reads them instead of onboarding records.
- The feed shows only the latest version of each record, not its history, because the loader reads current status queries.
- No dependency, table, or migration was added.

## Alternatives considered

- **Sample or placeholder opportunities.** Rejected: it would show activity that has not occurred (BR-080).
- **Placing the composition in Onboarding.** Rejected: the overview outlives the journey, and Onboarding owns journey progress, not workspace presentation.

## Verification

`overview-profile.test.ts` covers empty and confirmed profiles, priority ordering, the current role, and the agent with its mode and default avatar. `overview-feed.test.ts` covers the empty feed, committed-only events newest first, skipped tools left out, and no activation entry without a confirmed persona. The screen was not exercised in a signed-in browser against a migrated database.
