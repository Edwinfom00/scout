# 0016: Better Auth server and social sign-in

Status: **Accepted**; sign-in methods amended by [ADR 0017](0017-email-otp-sign-in.md) and [ADR 0018](0018-password-sign-in-and-recovery.md)
Date: 2026-12-07

## Context

ADR 0001 selects Better Auth for authentication. DEC-017 (sign-in and identity recovery methods) was Open. The user asked for the Better Auth server part only, with Google and GitHub sign-in, server hooks, and rate limiting.

## Decision

Accepted by the user's request on 2026-12-07:

| Concern | Choice |
|---|---|
| Sign-in methods | Google and GitHub OAuth only. Email and password is disabled. This resolves the sign-in half of DEC-017; recovery methods stay **Open** |
| Location | `src/modules/identity/`: `server/auth.ts` (`createAuth`, lazy `getAuth`), `server/auth-hooks.ts`, `server/auth-events.ts`, `server/queries.ts` (`getCurrentSession`, `requireSession`), `constants/auth.ts` |
| Route | `src/app/api/auth/[...all]/route.ts` delegates to `getAuth().handler` |
| Persistence | Drizzle adapter (`pg`, no transactions over `neon-http`). Tables `user`, `session`, `account`, `verification`, `rate_limit` in `src/db/auth-schema.ts`; migration `drizzle/0000_*.sql`. Native `uuid` IDs, UTC `timestamptz`, unique `(provider_id, account_id)` |
| Sessions | 7-day expiry, refreshed daily, 1-hour fresh age; 5-minute encrypted (`jwe`) cookie cache; cookie prefix `scout`; secure cookies when `BETTER_AUTH_URL` is HTTPS |
| Rate limiting | Always enabled, stored in the database (works across serverless instances). Global 100 per minute; social sign-in and OAuth callbacks 10 per minute; link, unlink, and session revocation 5 per minute; account deletion 3 per hour |
| Accounts | OAuth tokens encrypted at rest. Implicit linking only when the provider reports a verified email matching the user's; no trusted-provider override, no different-email linking |
| Hooks | Database hooks refuse to create a user with an unverified provider email, and emit `auth.*` security events (user created or rejected, session created or revoked, account linked or unlinked) carrying IDs only, never email, token, IP, or user agent |
| Telemetry | Better Auth telemetry disabled |

## Consequences

- No client, UI, proxy, or protected route exists yet. `requireSession` throws `UnauthenticatedError`; callers decide the response.
- Tenant membership and the persistent agent (ADR 0003) are not created at sign-in yet; they remain M1 Identity work.
- `logAuthSecurityEvent` writes JSON to the server log. It is replaced by the audit sink when that M1 work lands.
- Rate-limit keys use `x-forwarded-for`. The trusted IP header must be confirmed with the hosting decision (DEC-015).
- The auth instance and database client are created on first use, so `next build` and CI need no secrets.
- The migration was applied on 2026-12-07 to the development database named by the local `DATABASE_URL`. No other environment exists (DEC-015).

## Alternatives considered

- Memory rate-limit storage: rejected; it resets per instance on serverless.
- Secondary storage (Redis): not available; no such provider is accepted.
- Trusting Google and GitHub for linking regardless of verification: rejected; it enables account takeover through unverified emails.

## Verification

`src/lib/__tests__/env.test.ts` covers auth environment validation. `src/modules/identity/server/__tests__/auth-hooks.test.ts` covers the unverified-email denial and the content of every security event. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` with no `DATABASE_URL` pass. A production-build smoke test with placeholder OAuth clients confirmed: `/ok` and `/get-session` respond; Google and GitHub sign-in return PKCE authorization URLs with the correct callbacks; an untrusted `callbackURL` gets 403; a cookie-bearing request from an untrusted origin gets 403; email sign-in is refused; the 11th social sign-in within a minute from one IP gets 429.
