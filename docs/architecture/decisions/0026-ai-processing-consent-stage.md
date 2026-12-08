# 0026: AI processing consent stage

Status: **Accepted**
Date: 2026-12-08

## Context

Stage 1 of the [onboarding journey](../agent-experience/onboarding-journey.md#3-stage-1-ai-consent) records an AI processing consent decision: a distinct, versioned record naming providers, processing locations, data classes, and purposes, granted or declined (FR-024, BR-070, AXP-011). Stage 0 exists ([ADR 0025](0025-onboarding-shell-and-base-notice-stage.md)). No AI processing notice text existed. DeepSeek's data-processing and cross-border review (DEC-021) and the notice text and jurisdictions (DEC-022) are Open, and whether a decline can reach activation (DEC-023) is Proposed. No tenant-private inference exists.

The user requested the next onboarding step on 2026-12-08.

## Decision

Accepted by the user's request on 2026-12-08.

| Concern | Choice |
|---|---|
| Notice | `ai_processing_notice` version `0.1.0-draft` (`constants/notices/`), registered in the Consent module with a pinned SHA-256 hash and a review copy in [`docs/product/ai-processing-notice-draft.md`](../../product/ai-processing-notice-draft.md) enforced by a test. It names DeepSeek, processing in the People's Republic of China, with an explicit "review pending" statement, and lists placeholders for controller, jurisdictions, legal basis, provider retention and training use, transfer mechanism, and record retention. Like every draft, it is offered only when `CONSENT_DRAFT_ACCEPTANCE=enabled` |
| Not a legal document kind | The notice reuses the document version type, selection, and rendering, but it is not in `LEGAL_DOCUMENT_KINDS`: `acceptLegalDocument` cannot accept it, and no `legal_acceptance` row can stand in for an AI decision |
| Disclosure | `AI_PROCESSING_DISCLOSURES` maps each notice version to structured providers (`providerKey`, `processingLocation`, `dataClasses`) and purposes. Data classes: `profile_facts`, `cv_text`, `target_preferences`, `geographic_preferences`, `conversation_messages`. Purposes: `profile_extraction`, `opportunity_ranking`, `document_drafting`, `agent_conversation`. A notice version without a disclosure cannot be decided |
| Record | Append-only table `ai_processing_consent_decision` (migrations `0004`, `0005`): notice version, status, language, and hash; the disclosure snapshot; `decision` (`granted` or `declined`); capture method; session; time. Update, delete, and truncate are refused by trigger. Rows are keyed by `user_id` until tenants exist |
| State | Derived from the latest decision: `granted`, `declined`, `not_decided`, `redecision_required` (current version requires re-consent), `notice_unavailable`, `record_mismatch`. Re-consent follows the ADR 0023 version rules. Repeating the current decision records nothing |
| Changing a decision | A new row; earlier rows remain as history. Post-activation revocation and its `paused` transition wait for activation |
| Onboarding progress | Stage 1 is available. `granted` and `declined` complete it, because its exit condition is a recorded decision; `redecision_required` invalidates it. Whether `declined` blocks activation is left to `ReadinessService` and DEC-023 |
| Entrypoints | Consent: `recordAiProcessingDecision` action, `getMyAiProcessingStatus` and `getAiProcessingNoticeForReview` queries, `consent.ai_processing.decided` change. Onboarding: `recordAiConsentDecision`, which validates `{ version, contentHash, decision }` and maps Consent errors |
| Interface | Step 02 shows the notice full width with the section bar from stage 0, then a two-option choice (allow, decline) with nothing preselected and one submit button. Re-decision opens with its own heading. After a decision, the screen shows both receipts, a note when declined, a "Change decision" action that reopens the stage with a back button, and step 03 as not yet available. Copy is English and French; the notice text is English only |

## Consequences

- With drafts disabled (always in production), the notice is unavailable and stage 1 cannot complete. This holds until DEC-021 and DEC-022 are accepted and a reviewed version is published.
- AXP-012 is not met by the draft: it names a provider whose review is not accepted. The draft gate is what keeps it out of production.
- No `inference.private` gate reads the decision yet, because no inference exists. AC-072 and AXP-011 need that gate when the first inference path is built.
- `declined` completes stage 1. If DEC-023 is accepted as Proposed, readiness must deny activation on `declined`; the stage itself does not change.

## Alternatives considered

- **Add the notice as a legal document kind and record grants as acceptances.** Rejected: acceptance cannot express a decline, and the generic accept action would become a second path to an AI consent record.
- **Model a decline as the absence of a record.** Rejected: the journey requires declining to be recorded.
- **Wait for DEC-021.** Rejected by the request; the draft gate keeps the unreviewed notice out of production, as in ADR 0023 and 0025.

## Verification

`ai-processing-consent.test.ts` covers granted and declined decisions, input rejection (no decision, unknown decision, client-supplied user, malformed hash), stale version and hash, draft gating, missing disclosure, idempotency, decision history, store failure, re-decision, non-material versions, hash mismatch, and user isolation. `onboarding-progress.test.ts` and `ai-consent-decision.test.ts` cover stage mapping and form input. `legal-documents.test.ts` pins the notice hash, checks review-copy parity, and requires a disclosure per version. `npm run lint`, `npm run typecheck`, `npm run test` (236 tests), and `npm run build` pass. Migrations `0004` and `0005` were applied to the development database on 2026-12-08.
