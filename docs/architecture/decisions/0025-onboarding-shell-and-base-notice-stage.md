# 0025: Onboarding shell and the base notice stage

Status: **Accepted**
Date: 2026-12-08

## Context

The [onboarding journey](../agent-experience/onboarding-journey.md) starts with stage 0, "Account and base notices": an authenticated account, a tenant, a `provisioned` agent, and an acknowledged base privacy notice. Authentication exists (M1.3 to M1.9) and the Consent module records versioned legal acceptances ([ADR 0023](0023-legal-agreement-consent-and-gates.md)). Tenants, the persistent agent, the outbox, and `ReadinessService` (M1 remainder) do not exist. No base privacy notice text existed, and no route followed sign-in.

The user requested the first onboarding step on 2026-12-08, with Linear, Liveblocks, and Velo onboarding as design references.

## Decision

Accepted by the user's request on 2026-12-08.

| Concern | Choice |
|---|---|
| Base privacy notice | A new legal document kind, `privacy_notice`, in the Consent registry. Version `0.1.0-draft` (`constants/notices/`) describes only the processing Scout performs today: account, credentials, sessions, security records, consent records, browser preferences, and the providers Neon, Resend, Google, and GitHub. Placeholders mark the controller, contact point, processing locations, and retention. It follows ADR 0023: pinned SHA-256 hash, exported review copy in [`docs/product/base-privacy-notice-draft.md`](../../product/base-privacy-notice-draft.md) enforced by a test, offered only when `CONSENT_DRAFT_ACCEPTANCE=enabled` |
| Acknowledgement record | The acknowledgement is a `legal_acceptance` row of kind `privacy_notice`, distinct from the agreement ([policy and approval §3](../trust-security/policy-and-approval.md#3-distinct-authorization-records), item 3). The user ticks one unchecked box that names what the notice covers; the server records the displayed version and hash and the notice's required sections. Migration `0003` adds the enum value. The ADR 0023 word floor applies to the agreement only |
| Consent gates | `OPERATION_REQUIREMENTS` is unchanged. Readiness will require the notice when `ReadinessService` composes onboarding gates |
| Onboarding module | `src/modules/onboarding/` holds the journey definition (`ONBOARDING_JOURNEY_VERSION = "1"`, the eleven stage keys, the stage states of the journey document) and `AVAILABLE_ONBOARDING_STAGES`, which lists only `account_and_notices` |
| Progress | Derived on every read from owner-committed records, not stored: stage 0 is `completed` when the current notice is acknowledged, `invalidated` when a new version requires re-acknowledgement, otherwise `not_started`. Every other stage is `not_started` and unavailable. The current stage is the first not completed or skipped. Nothing the client sends marks a stage complete |
| Entrypoints | `server/queries.ts`: `getOnboardingOverview` (redirects to sign-in without a session) and `redirectToStart`. `server/actions.ts`: `acknowledgeBaseNotice`, which validates `{ version, contentHash, affirmed }` and delegates to Consent's `acceptLegalDocument`, mapping its errors to stable onboarding errors |
| Routes | `/[locale]/onboarding` in an `(onboarding)` route group. `/` redirects to `/onboarding` with a session and to `/sign-in` without one (`instant = false`, a blocking redirect) |
| Interface | A sticky header (logo, language, theme, sign out), a left step rail listing all eleven stages with done, current, needs-review, and locked states, a segmented progress bar below `lg`, and one content column. Stage 0 has two screens. The welcome shows three expectations (resumable, inactive until activation, one decision at a time) and one start button. The notice screen has a back button, version and draft badges, the notice rendered full width in the page with a sticky section bar that highlights the section being read, and the acknowledgement form after the last section. Re-acknowledgement opens directly on the notice screen. After acknowledgement the screen shows a receipt and that AI consent is not yet available. Copy is in English and French; the notice text is English only, as the Consent registry allows |
| Sign out | Identity owns `useSignOut` and `SignOutButton` |

## Consequences

- With `CONSENT_DRAFT_ACCEPTANCE` disabled (always in production), the notice is unavailable and stage 0 cannot complete. This is intended until DEC-036 publishes a reviewed notice.
- Stage 0's tenant and `provisioned` agent conditions are not checked, because those records do not exist. When Identity provisions them (M1 remainder), stage 0 must also require them, and acknowledgement rows need `tenant_id` (ADR 0023 follow-up).
- Progress is not persisted, so there is no `OnboardingProgress` table and no `OnboardingStageCompleted.v1` event yet. A table becomes necessary when a stage has state its owner does not hold, such as `skipped` connections or `in_progress` drafts.
- Every signed-in user lands in onboarding; there is no operational workspace to reach.
- The onboarding shell is the constrained onboarding access state of [policy and approval §4](../trust-security/policy-and-approval.md#4-onboarding-and-access-gates). It grants no operational access.

## Alternatives considered

- **Persist `OnboardingProgress` now.** Rejected: its rows need `tenant_id`, which does not exist, and a stored copy of state the Consent module already owns could disagree with it.
- **An onboarding-owned acknowledgement table.** Rejected: notice acknowledgement is a consent record, and the Consent module already provides versioning, pinned hashes, append-only history, and re-consent.
- **Reuse Velo's onboarding.** Rejected by [conventions](../conventions.md#velo-specific-choices-not-inherited-automatically). Only presentation patterns were borrowed: the header, segmented progress, and step heading.

## Verification

`onboarding-progress.test.ts` covers the stage list, state mapping, re-acknowledgement, and that no later stage becomes available or complete. `acknowledge-notice.test.ts` covers the input schema, including an unticked box and a client-supplied user. `legal-documents.test.ts` pins the notice hash and checks review-copy parity. `npm run lint`, `npm run typecheck`, `npm run test` (197 tests), and `npm run build` pass. Migration `0003_privacy_notice_kind` was applied to the development database on 2026-12-08. Without a session, `/` and `/onboarding` redirect to `/sign-in` in `next dev`.
