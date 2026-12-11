# 0041: Tool connections stage

Status: **Accepted**
Date: 2026-12-11

## Context

On 2026-12-11 the user asked for onboarding stage 7, tool connections, built on the Composio setup from [ADR 0040](0040-composio-setup-and-connection-hook.md), with LinkedIn added and the tools that matter most for a job search marked as recommended. The user then asked for a live search of Composio's catalog, with any result connectable. The [onboarding journey](../agent-experience/onboarding-journey.md) makes the stage optional (BR-003): each offered tool ends connected, skipped, or deferred. It also requires per-capability access with read and act kept separate, and states that a connection is not authority.

ADR 0040 required a connection to check the `external_connection` gate from [ADR 0023](0023-legal-agreement-consent-and-gates.md) before it starts. That gate requires the AI Delegation Agreement, which is accepted at stage 9, after stage 7. [Policy and approval §4](../trust-security/policy-and-approval.md#4-onboarding-and-access-gates) allows optional connector setup while onboarding is in progress. The user chose to allow connecting during onboarding and to gate the use of a connection instead.

## Decision

| Concern | Choice |
|---|---|
| Owner | A new Connections module (`src/modules/connections/`) records the user's connection decisions. It depends on no other module and reaches Composio only through the shared `ComposioGateway` port |
| Curated tools | `OFFERED_TOOLS`, version `1`: LinkedIn (read, act), Gmail (read, act), Outlook (read, act), Google Calendar (read, act), GitHub (read), Slack (act). LinkedIn, Gmail, Outlook, and Google Calendar are `recommended`. `linkedin` joins the `ComposioToolkit` constant, now the curated set (`CuratedToolkit`) |
| Composio catalog | Amends ADR 0040's closed enum: any toolkit slug matching `^[a-z0-9][a-z0-9_]{0,63}$` is accepted at the boundary (`ToolkitSlug`). The search box queries Composio's live catalog in the background (`toolkits.list` with `search`, native toolkits, sorted by usage) through the `ComposioGateway` port, debounced on the client and cached on the server for 10 minutes. Only toolkits with Composio-managed auth are returned or accepted. A catalog toolkit is authorized only after the server confirms it with `toolkits.retrieve`; it offers generic read and act access, and its name, logo, and description come from Composio and are shown as text. Once the user decides on one, it joins the stage like a curated tool |
| LinkedIn | Verified 2026-12-11 at `docs.composio.dev/toolkits/linkedin`: toolkit slug `linkedin`, Composio-managed OAuth, default scopes `openid`, `profile`, `email`, `w_member_social`. The copy promises only the basic identity and publishing posts the user approves, not work history, messages, or applications |
| Record | `tool_connection_decision` (migrations `0018`, `0019`, `0020`): append-only rows of user, toolkit, decision (`authorized`, `connected`, `skipped`, `deferred`, `disconnected`), access (`read`, `act`), catalog version, session, and time. `UPDATE` is refused by a trigger. The latest row per toolkit decides its state. Rows are deleted with the user |
| Connector authorization | Before a connection starts, the user picks the access the tool may be used for; nothing is preselected. The `authorized` row is Scout's record of connector authorization ([policy and approval §3](../trust-security/policy-and-approval.md#3-distinct-authorization-records), item 4). It grants no action-class consent |
| Starting | `POST /api/composio/connections/[toolkit]` returns `403 authorization_required` unless the latest row for that toolkit is `authorized` |
| Connected | After the Connect Link returns, the stage asks the server to verify. The server reads Composio's accounts for the signed-in user and records `connected` only for an `ACTIVE` account, carrying the authorized access. Redirect query parameters are never trusted and are stripped from the URL |
| Disconnect | `DELETE` records `disconnected` first, then asks Composio to delete the accounts. If the record cannot be written, Composio is not contacted (`503 connection_state_unavailable`). If Composio fails after the record, the response is `disconnected` with `providerCleanup: "pending"` |
| Set aside | `skipped` and `deferred` are recorded per tool. "Decide the rest later" defers every undecided tool; it never overrides a connection in progress. A connected tool must be disconnected before it can be skipped or authorized again |
| Stage gate | The stage is `completed` when every offered tool's latest row is `connected`, `skipped`, `deferred`, or `disconnected`, and `in_progress` once any row exists. It is not a BR-002 activation gate. Writes go through onboarding actions that check the session and that stages 0 to 6 are finished |
| Agreement gate | Amends ADR 0040: connecting during onboarding does not check `external_connection`. Using a connection (tool execution, not built) must check it, along with the delegation policy and action-class consent |
| Live status | Each card reads Composio status through `useComposioConnection`. A tool recorded as `connected` that Composio reports as disconnected is shown as "access lost" with a disconnect path; Scout's record is unchanged |
| Screen | A hub strip with the agent, a rail of tools coloured by state, counts, the finish action, and three assurances; a search box with filters (all, recommended, to decide, connected, later or skipped); tool tiles three per row that open the shared entry dialog with the access checklist, Connect, Later, and Skip; a "More from Composio" section for catalog results; and a receipt with an edit path on the summary page. Corners are at most `rounded-md` and nothing uses a shadow. English and French copy |

## Consequences

- Connection state lives in Scout and in Composio. Health monitoring, scope introspection, and webhooks ([connections, OAuth, and credentials](../integrations/connections-oauth-and-credentials.md)) are not built, so lost access is detected only when the stage reads Composio.
- Requested OAuth scopes come from Composio-managed auth configs, not from the access the user chose. Scope minimization per capability waits for DEC-061 (OAuth client ownership and scopes). The access record still bounds what Scout may use.
- The Composio user ID is still the Better Auth user ID (ADR 0040), not a keyed pseudonym as the integration document proposes.
- Deleting a user deletes their decision rows but does not delete their Composio accounts. Deletion cleanup waits for DEC-033.
- Opening the catalog means Scout can hold connections to apps it has not reviewed. Their access is recorded with generic read and act text; per-app capability review is left to the tool registry and DEC-060.
- DEC-060, DEC-061, and DEC-062 stay Open; in production, connections remain subject to those decisions.

## Alternatives considered

- **Keep the agreement gate on connecting.** Rejected by the user: nobody could connect during onboarding, because the agreement comes two stages later.
- **Record access in the Consent module and lifecycle in Connections.** Not chosen: two records for one user decision, and the policy document already places connector authorization with the connection record.
- **Trust Composio's callback parameters.** Rejected: identity and status come only from a server-side account lookup for the signed-in user.
- **Show catalog results without letting users connect them.** Rejected by the user.
- **Treat an authorized but unfinished connection as decided.** Rejected: the exit condition is connected, skipped, or deferred.

## Verification

`connections-service.test.ts` covers access validation, the unconfigured path, start authorization, connection only after an `ACTIVE` account, refusal without authorization, provider failure, stage completion, deferral that skips in-progress connections, disconnect, and store failure. `connections-boundaries.test.ts` covers module dependencies, the server marker, no SDK import, no persona input, and the stage write gates. `route-handler.test.ts` covers the `403` start refusal, recording before provider deletion, the `503` path, and pending cleanup. `onboarding-progress.test.ts` and `tool-connection-state.test.ts` cover the stage states and display. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. Catalog search, lookup, and the slug boundary are covered by service and route tests. Migrations `0018`, `0019`, and `0020` were generated and not applied. No Composio account was contacted, and the screen was not viewed in a signed-in browser.
