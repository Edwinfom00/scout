# 0040: Composio setup and connection hook

Status: **Accepted**, amended by [ADR 0041](0041-tool-connections-stage.md)
Date: 2026-12-11

## Context

[ADR 0001](0001-validated-application-stack.md) chose Composio for user-authorized third-party connections, and [ADR 0011](0011-provider-agnostic-integration-architecture.md) put it behind ports. On 2026-12-11 the user asked to set up Composio with a shared library and a reusable hook, so that each later connection is added by calling the hook with a toolkit enum value, and to stop there.

DEC-061 (OAuth client ownership and scope reviews) and DEC-062 (Composio commercial and retention terms) are Open. The Connections module, connector consent records, capability registration, and readiness do not exist yet.

## Decision

| Concern | Choice |
|---|---|
| Package | `@composio/core`, pinned to exactly `0.34.0` |
| Environment | One optional variable, `COMPOSIO_API_KEY` (the project key), validated in `src/lib/env.ts`. `getComposioEnv()` returns `null` when it is unset |
| Toolkit enum | `ComposioToolkit` in `src/lib/composio/toolkits.ts` lists the allowed toolkit slugs: `gmail`, `outlook`, `googlecalendar`, `github`, and `slack`, each checked against the Composio toolkit catalog. Adding a connection means adding one entry. LinkedIn is left out until ADR 0001's verification is done. Amended by [ADR 0041](0041-tool-connections-stage.md): LinkedIn was added, the enum became the curated set, and any catalog slug confirmed by Composio is accepted |
| Port | `ComposioGateway` in `src/lib/composio/connections.ts` lists a user's accounts for a toolkit, creates a Connect Link, and deletes an account. It imports no SDK type. `getConnectionStatus`, `startConnection`, and `disconnect` return results, never exceptions: `unconfigured` or `unavailable`. Status is `connected` (an `ACTIVE` account), `pending` (`INITIALIZING` or `INITIATED`), or `disconnected` |
| Adapter | `src/lib/composio/client.ts` (server-only) builds one `Composio` client and gateway. Status and disconnect use `connectedAccounts.list` filtered by user and toolkit, and `connectedAccounts.delete`. Connecting creates a session with `manageConnections: false` and calls `session.authorize(toolkit, { callbackUrl })` |
| Identity | The Composio user ID is the Better Auth user ID. No other identity is created |
| Route | `/api/composio/connections/[toolkit]` answers `GET` (status), `POST` (Connect Link), and `DELETE` (disconnect) for the signed-in user only, with `no-store`. It returns `401` when signed out, `404` for a slug outside the enum, `503` when the key is unset, and `502` when Composio fails. `POST` takes an optional relative `returnTo` path and builds the callback on `BETTER_AUTH_URL`, so it cannot redirect to another origin |
| Hook | `useComposioConnection(ComposioToolkit.Gmail)` in `src/hooks/use-composio-connection.ts` returns `status`, `error`, `isLoading`, `isConnected`, `isBusy`, `connect(returnTo?)`, `disconnect()`, and `refresh()`. `connect` sends the browser to the Connect Link and returns to the current page by default |
| Import boundary | Only `src/lib/composio/client.ts` imports `@composio/core`. The client never receives account IDs, tokens, or the API key (ARC-050) |

## Consequences

- No screen uses the hook yet. The first connector feature must record connector consent and check the legal agreement gates ([ADR 0023](0023-legal-agreement-consent-and-gates.md)) before it starts a connection. Amended by [ADR 0041](0041-tool-connections-stage.md): connecting requires a recorded connector authorization, and the agreement gate applies to using a connection.
- Tool execution, sessions for agents, triggers, and webhooks are not set up.
- OAuth client ownership and scopes stay Open (DEC-061), and so do Composio's commercial terms (DEC-062). Composio-managed auth configs are used until then.

## Alternatives considered

- **`session.toolkits()` for status.** Not used: it needs a session for each read; `connectedAccounts.list` filters by user and toolkit in one call.
- **Server actions instead of a route.** Rejected: one route keeps the hook generic for every toolkit.
- **Free-form toolkit strings.** Rejected: the enum keeps the route closed to toolkits Scout has not chosen.

## Verification

`connections.test.ts` and `route-handler.test.ts` cover status mapping, the unconfigured fail-closed paths, error mapping, deleting only live and pending accounts, sign-in and enum checks, and refusal of absolute return paths. `env.test.ts` covers the key. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. No Composio account was contacted.
