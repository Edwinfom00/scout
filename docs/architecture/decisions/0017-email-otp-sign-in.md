# 0017: Email OTP sign-in

Status: **Accepted**; password-reset codes enabled by [ADR 0018](0018-password-sign-in-and-recovery.md); Resend delivery added by [ADR 0022](0022-resend-delivery-for-authentication-codes.md)
Date: 2026-12-07

## Context

[ADR 0016](0016-better-auth-server-and-social-sign-in.md) limited sign-in to Google and GitHub. The user asked for passwordless email one-time-code sign-in on the server, with the email provider (Resend) connected later.

## Decision

Accepted by the user's request on 2026-12-07. This amends the sign-in half of DEC-017; recovery methods stay **Open**.

| Concern | Choice |
|---|---|
| Method | Better Auth `emailOTP` plugin. Endpoints `/email-otp/send-verification-otp` (type `sign-in`) and `/sign-in/email-otp`. A first sign-in creates the user with a verified email; an existing user with the same email signs into that account |
| Code | 6 digits, 5-minute expiry, 3 attempts, stored hashed in `verification`; a new request rotates the code |
| Surface | Only `sign-in` codes are delivered. Check, verify-email, password-reset, and change-email endpoints are in `disabledPaths` (404); a request for another code type is refused and emits `auth.otp.refused` |
| Rate limiting | Code requests 3 per minute, sign-in attempts 5 per minute, per IP, in the existing database store |
| Sender port | `AuthOtpMailer` in `src/modules/identity/server/auth-otp-mailer.ts`, injected into `createAuth({ otpMailer })`. `getAuth` selects the sender as described in [ADR 0022](0022-resend-delivery-for-authentication-codes.md): `resendOtpMailer` when email is configured, otherwise `developmentConsoleOtpMailer` in development and `unavailableOtpMailer` (throws `AuthOtpMailerUnavailableError`) elsewhere |
| Events | `auth.otp.sent`, `auth.otp.delivery_failed` (purpose only), `auth.otp.refused`; never the email address or code |

## Consequences

- Superseded by [ADR 0022](0022-resend-delivery-for-authentication-codes.md): codes are delivered through Resend when `RESEND_API_KEY` and `EMAIL_DOMAIN` are set.
- The development mailer prints the email address and code to the server log. It must never run outside local development.
- Better Auth runs the sender through `runInBackgroundOrAwait` and swallows its errors, so the request endpoint always answers `{ success: true }`. A delivery failure is visible only through `auth.otp.delivery_failed`.
- Sign-in by email code opens accounts to any address that can receive mail; anti-abuse beyond rate limiting (captcha, disposable-domain blocking) is not decided.
- No migration: the plugin uses the existing `verification` table.

## Alternatives considered

- Magic links: rejected by the request for codes.
- `disableSignUp`: not chosen; email codes are a full sign-in method like the social providers.
- Plain or encrypted code storage: rejected; hashing is sufficient because codes are rotated, not resent.

## Verification

`src/modules/identity/server/__tests__/auth-otp.test.ts` covers delivery, refusal of non-sign-in codes, delivery-failure events, event content, and the fail-closed mailer selection. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. A production-build smoke test with placeholder OAuth clients confirmed: a code request answers 200 and emits `auth.otp.delivery_failed` with no sender; a wrong code gets 400 `INVALID_OTP`; disabled paths get 404; the 4th code request within a minute gets 429.
