# 0022: Resend delivery for authentication codes

Status: **Accepted**
Date: 2026-12-07

## Context

ADRs [0017](0017-email-otp-sign-in.md) and [0018](0018-password-sign-in-and-recovery.md) left the `AuthOtpMailer` port with only a development console sender, so sign-in and password-reset codes never reached an inbox. [ADR 0019](0019-email-templates-and-preview.md) built `sendEmail` on Resend with `sign-in-code` and `password-reset-code` templates but wired none of them to a flow. The user asked for codes to be sent through Resend.

## Decision

Accepted by the user's request on 2026-12-07.

| Concern | Choice |
|---|---|
| Provider | Resend, through the existing `sendEmail` in `src/lib/email` |
| Adapter | `resendOtpMailer` in `src/modules/identity/server/auth-otp-mailer.ts` |
| Templates | `sign-in` → `sign-in-code` (sender `verify`); `forget-password` → `password-reset-code` (sender `security`). `expiresInMinutes` comes from `AUTH_EMAIL_OTP.expiresIn` |
| Selection | `resolveOtpMailer({ nodeEnv, emailConfigured })`. If `RESEND_API_KEY` or `EMAIL_DOMAIN` is set, use `resendOtpMailer` in every environment. Otherwise use `developmentConsoleOtpMailer` in development and `unavailableOtpMailer` everywhere else |
| Configuration errors | Setting only one variable, or an invalid one, still selects Resend. `getEmailEnv` then throws a named validation error, so a misconfiguration never falls back to the console silently |

## Consequences

- Codes are delivered in development as well whenever the email variables are set. To use the console sender locally, leave both variables unset.
- `EMAIL_DOMAIN` must be verified in Resend. Resend rejects sends from `verify@` and `security@` an unverified domain. `sendEmail` raises `EmailDeliveryError`, and Better Auth logs it as `Failed to run background task`. The endpoint still answers `{ success: true }`, and `auth.otp.delivery_failed` is emitted.
- The address and code are passed only to Resend. Security events stay purpose-only.
- No retries and no idempotency key: each request rotates the code, so a retried old code would be useless.

## Verification

`auth-otp.test.ts` covers the template for each purpose, propagation of provider rejections, and mailer selection for every combination of `NODE_ENV` and configuration. `env.test.ts` covers `isEmailEnvDeclared`. `npm run lint`, `npm run typecheck`, and `npm run test` pass.
