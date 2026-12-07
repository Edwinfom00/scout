# 0020: Authentication UI and form foundation

Status: **Accepted**; copy location and panel colors amended by [ADR 0021](0021-interface-localization-and-theme.md)
Date: 2026-12-07

## Context

ADRs [0016](0016-better-auth-server-and-social-sign-in.md), [0017](0017-email-otp-sign-in.md), and [0018](0018-password-sign-in-and-recovery.md) built the auth server with no client or UI. The user asked for sign-in and registration screens inspired by Velo's, with Scout's own right-hand panel, connected to the server. DEC-014 left React Hook Form **Open**.

## Decision

Accepted by the user's request on 2026-12-07:

| Concern | Choice |
|---|---|
| Routes | `src/app/(auth)/`: `/sign-in` (Google, GitHub, password), `/sign-in/code` (email code), `/sign-up` (Google, GitHub, name and email code), `/forgot-password` (reset or first password by code). Pages only wrap a view in `ErrorBoundary` and `Suspense` |
| Server connection | The browser calls `/api/auth/*` through the Better Auth client (`src/modules/identity/client/auth-client.ts`). Server actions calling `auth.api` are not used: Better Auth applies `rateLimit` and `disabledPaths` only to HTTP requests, so `auth.api` would bypass ADR 0016–0018 limits |
| Registration | There is no password sign-up (ADR 0018). `/sign-up` sends a `sign-in` code; the first `/sign-in/email-otp` call creates the user with the entered name. An existing email signs into that account |
| Email in flows | Code and reset steps keep the email in component state, never in the URL |
| Errors | `client/auth-errors.ts` maps Better Auth codes and HTTP 429 to copy in `constants/copy.ts`; server text is never shown |
| After sign-in | `AUTH_ROUTES.afterSignIn` is `/`. Views redirect signed-in users there through `redirectIfAuthenticated` |
| Forms | React Hook Form with `@hookform/resolvers` Zod resolver. This accepts DEC-014 for React Hook Form; `drizzle-zod` stays **Open** |
| Layout | Form column on the left; on `lg` and up, `AuthFieldPanel`: a framed charcoal (`#2a2a2a`) tile with a compass radar built from the Scout mark, white linework and blue signals. Its roles and figures are illustrative copy, not data |

## Consequences

- Google and GitHub buttons work only when their client variables are set; with any auth variable missing, auth views show the error state.
- Outside development no code email is delivered until a real `AuthOtpMailer` is wired (ADR 0017), so code sign-in, registration, and password setting work only in `npm run dev`.
- No sign-out, protected app route, or onboarding exists yet; `/` is the post-sign-in destination until one does.
- Reloading a code step returns to the email step; the user requests a new code.

## Alternatives considered

- Velo's server actions over `auth.api`: rejected for the rate-limit bypass above.
- Email in the query string for the code step (Velo's `/verify-email?email=`): rejected; it leaks addresses into history and logs.
- Velo's product-preview showcase: not reused; Scout's panel is its own.

## Verification

`src/modules/identity/client/__tests__/auth-errors.test.ts` covers error mapping. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass without auth secrets. Against a production build with placeholder OAuth clients: every auth page answers 200; a wrong password gets 401 `INVALID_EMAIL_OR_PASSWORD`; a wrong code gets 400 `INVALID_OTP`; code and reset requests answer 200; GitHub returns an authorization URL; the 4th code request in a minute gets 429.
