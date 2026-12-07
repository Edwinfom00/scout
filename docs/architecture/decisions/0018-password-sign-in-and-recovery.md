# 0018: Password sign-in and password recovery

Status: **Accepted**
Date: 2026-12-07

## Context

[ADR 0016](0016-better-auth-server-and-social-sign-in.md) disabled email and password; [ADR 0017](0017-email-otp-sign-in.md) added email OTP sign-in and disabled the OTP password-reset endpoints. The user asked for the server part of password recovery and chose to add password sign-in with reset.

## Decision

Accepted by the user's request on 2026-12-07. This amends the sign-in half of DEC-017 and resolves its recovery half for passwords.

| Concern | Choice |
|---|---|
| Sign-in | `emailAndPassword` enabled with `disableSignUp` and `requireEmailVerification`. `/sign-up/email` is disabled (404). Accounts are still created only through Google, GitHub, or email OTP, so every user has a verified email |
| Setting and recovering a password | Emailed 6-digit code through the `emailOTP` plugin: `/email-otp/request-password-reset` sends a `forget-password` code, `/email-otp/reset-password` checks it and sets the password. A user with no password gets a `credential` account on first reset; this is how a password is first set |
| Code | Same as sign-in codes: 6 digits, 5-minute expiry, 3 attempts, hashed. Unknown emails answer `{ success: true }` and receive nothing |
| Password | 12 to 128 characters; Better Auth default scrypt hashing |
| After reset | All of the user's sessions are revoked; `auth.password.reset` carries the user ID only |
| Link-based reset | Disabled: `/request-password-reset`, `/reset-password`, and the deprecated `/forget-password/email-otp` return 404. No `sendResetPassword` is configured, so `/reset-password/:token` has no token to accept |
| Rate limiting | Password sign-in 5 per minute, reset-code requests 3 per minute, reset attempts 5 per minute, change password 5 per minute, per IP |
| Sender | The existing `AuthOtpMailer` port; purpose `forget-password` is added to `AUTH_OTP_PURPOSES` |

## Consequences

- Reset codes are delivered through Resend with the `password-reset-code` template ([ADR 0022](0022-resend-delivery-for-authentication-codes.md)).
- Better Auth's `/change-password` (current password plus session) is available with password sign-in. No client or UI exists.
- Without database transactions (`neon-http`), session revocation, code consumption, and the password write are not atomic; sessions are revoked first, so a failure keeps the old password.
- Anyone who controls the mailbox can set a password, the same trust boundary as email OTP sign-in.
- No migration: `account.password` and `verification` already exist.

## Alternatives considered

- Reset links (`sendResetPassword`): rejected; codes reuse the existing sender port and code limits.
- Open password sign-up: rejected; it would create users with unverified emails, which the user-creation hook refuses.

## Verification

`src/modules/identity/server/__tests__/auth-otp.test.ts` covers delivery of `forget-password` codes and refusal of the remaining types; `auth-password.test.ts` covers the reset event. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. A production-build smoke test with placeholder OAuth clients confirmed: password sign-up, link-based reset, and the deprecated OTP endpoint get 404; a reset-code request answers 200 and the 4th within a minute gets 429; a wrong code gets 400 `INVALID_OTP`; a short password gets 400 `PASSWORD_TOO_SHORT`; unknown credentials get 401.
