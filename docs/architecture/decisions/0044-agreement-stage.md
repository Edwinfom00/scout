# 0044: Onboarding stage 9, the AI Delegation Agreement

Status: **Accepted**
Date: 2026-12-14

## Context

[ADR 0043](0043-delegation-policy-generation-and-approval.md) completed stage 8, so stage 9 is next in the [onboarding journey](../agent-experience/onboarding-journey.md#8-stage-9-agreement): the current AI Delegation Agreement is shown in full with export and accepted affirmatively (FR-021, AC-006, BR-005). [ADR 0023](0023-legal-agreement-consent-and-gates.md) already built the Consent side: versioned documents with pinned hashes, acceptance bound to the exact version and hash with required acknowledgements, append-only history, re-consent, withdrawal, and the gates. It left the stage without a screen or progress state. DEC-020 is **Open**: the agreement is the draft `0.1.0-draft`, offered only when `CONSENT_DRAFT_ACCEPTANCE=enabled`, which production refuses. On 2026-12-14 the user asked to work on the next onboarding step.

## Decision

| Concern | Choice |
|---|---|
| Owner | Consent keeps the document, acceptance, and gates. Onboarding owns the stage state, the action that calls Consent, the export route, and the screen. No table, migration, or dependency is added |
| Stage state | `agreement` is `accepted`, `not_accepted`, `reconsent_required`, or `unavailable`. `unavailable` holds whenever Consent offers no current version, whatever the records say. Accepted completes stage 9, re-consent invalidates it, and a withdrawn or mismatched record counts as not accepted. The stage is listed as available only while a version is offered |
| Acceptance | `acceptDelegationAgreement` checks the session, then that stage 9 is unlocked (every earlier stage finished, including the approved policy), then a strict input: version, content hash, acknowledged section IDs, and `affirmed: true`. It passes the user's own acknowledgements to Consent, which refuses anything but the current version and hash and requires all seven required sections. Stable errors: `stage_locked`, `agreement_unavailable`, `agreement_changed`, `acknowledgements_incomplete`, `store_unavailable` |
| Export | `GET /api/consent/agreements/[version]` returns the canonical Markdown export, the exact text the content hash is computed from, to a signed-in user, for the offered version or a version that user accepted. `private, no-store` caching. The PDF rendering rule stays with DEC-031 |
| Screen | When a version is offered, stage 9 shows a header named for the agent, a metadata bar (version, draft badge, sections, word count, English only, fingerprint, download), a draft warning, a re-consent notice, a reader with a contents rail, key-section markers and per-section read progress, and an acceptance panel: one confirmation per required section with a jump link, a final acceptance naming the version, a scope note, and the full fingerprint. Accepting refreshes the journey. The policy reader's scroll tracking became the shared `useDocumentReader` hook |
| Unavailable | With no offered version, the journey shows the saved receipts and a locked stage 9 explaining that the agreement is under professional review, as before |
| After acceptance | The summary adds an agreement receipt with download and a note when a draft was accepted, and the locked next step becomes stage 10, activation, which waits for `ReadinessService` |

## Consequences

- AC-006 is met in the application for the draft in development. Production still cannot accept the agreement until DEC-020 publishes a reviewed version.
- A draft acceptance never satisfies a published version (ADR 0023), so testers will be asked to accept again after publication.
- The agreement text is English only. Its translation is part of the professional review.
- Withdrawal exists in Consent but has no control on this screen yet. It should be offered wherever the user manages consents after activation.
- Persona is used only for the displayed agent name and accent; it is not an input to acceptance or stage state.

## Alternatives considered

- **A separate review page like the policy's.** Rejected: stage 9 has one document and one decision, so the stage itself is the review page.
- **Filling the required acknowledgements on the server, as stage 0 does.** Rejected: the agreement asks for one confirmation per key section, so the server forwards what the user ticked and Consent checks completeness.
- **A PDF export.** Deferred: the content hash is defined over the Markdown export, and the agreement's PDF layout waits for DEC-031.

## Verification

`agreement-stage.test.ts` covers state mapping, the unavailable override, receipts for accepted, re-consent, and withdrawn records, word counting, and error mapping. `onboarding-progress.test.ts` covers availability, completion, invalidation, the lock behind stage 8, and activation becoming current. `agreement-boundaries.test.ts` checks that the action verifies session, unlocked stage, and input before calling Consent, forwards the user's acknowledgements, and that the export checks session and version access before exporting. `npm run lint`, `npm run typecheck`, `npm run test` (962 tests), and `npm run build` pass. The screen was not exercised in a signed-in browser against a migrated database.
