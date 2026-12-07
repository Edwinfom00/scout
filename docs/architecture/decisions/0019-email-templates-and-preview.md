# 0019: Email templates and preview

Status: **Accepted**
Date: 2026-12-07

## Context

`src/lib/email` sends through Resend with a typed template registry, but the registry was empty. The user asked for every Scout email template, styled after the React Email demo "Matte" template, and a local preview on port 3003.

## Decision

Accepted by the user's request on 2026-12-07:

| Concern | Choice |
|---|---|
| Rendering | `react-email` 6 for components and `render` (HTML and plain text). `@react-email/components` is deprecated upstream and is not used |
| Preview | `@react-email/ui` (dev dependency); `npm run email:dev` serves `src/emails/` at `http://localhost:3003` |
| Location | One template per file in `src/emails/`, with a default export and `PreviewProps`. Shared layout, blocks, and tokens live in `src/emails/_components/`, which the preview ignores |
| Registry | `src/lib/email/templates.ts` maps each name to its sender, type (`transactional` or `notification`), component, and subject (static or built from props). `renderEmailTemplate` is async |
| Sending | `EMAIL_TEMPLATE` is the enum of template names. `sendEmail(EMAIL_TEMPLATE.X, { props, to })` takes the sender and type from the registry, so callers never choose them |
| Style | Matte layout adapted to the [brand](../../product/brand.md): warm canvas, 640 px white card with a soft shadow, 48 px headline, plain label/value rows without separators, ink button with cream text, centered sign-in code in a system-UI face with tabular figures |

Templates and senders:

| Template | Sender | Purpose |
|---|---|---|
| `welcome` | `welcome` | Account created; setup steps |
| `sign-in-code` | `verify` | Email OTP sign-in ([ADR 0017](0017-email-otp-sign-in.md)) |
| `password-reset-code` | `security` | Password reset code ([ADR 0018](0018-password-sign-in-and-recovery.md)) |
| `password-changed` | `security` | Password changed, sessions revoked |
| `new-sign-in` | `security` | Sign-in from an unseen device |
| `agent-update` | `notifications` | Agent update or approval request |
| `weekly-digest` | `digest` | Weekly activity and top matches |
| `support-reply` | `support` | Support team reply |
| `payment-receipt` | `billing` | Payment receipt |

Templates are presentation only. This record does not wire any of them to a flow; [ADR 0022](0022-resend-delivery-for-authentication-codes.md) later wired `sign-in-code` and `password-reset-code` to the OTP mailer, and new-sign-in detection, notifications, digests, support, and billing remain governed by their own milestones and register entries.

## Consequences

- `sendEmail` renders HTML and plain text from the same component.
- Changing a template's sender or type is a registry edit, not a change at each call site.
- Template copy that describes behavior (session revocation, approval before acting) must change if that behavior changes.
- Templates take preformatted strings for dates, amounts, and durations; callers format them.

## Verification

`src/lib/email/__tests__/templates.test.ts` renders every template from its preview props, checks codes in HTML and text, dynamic subjects, and HTML escaping. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass.
