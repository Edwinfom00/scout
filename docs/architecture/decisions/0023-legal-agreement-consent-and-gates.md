# 0023: Legal agreement consent records and access gates

Status: **Accepted**
Date: 2026-12-07

## Context

AC-006, AC-007, BR-002, BR-005, SEC-010, and SEC-011 require that the AI Delegation Agreement is versioned, reviewable, and exportable, that its acceptance is affirmative and recorded, and that operational access stays blocked without it. [Policy and approval §3](../trust-security/policy-and-approval.md#3-distinct-authorization-records) keeps agreement acceptance separate from delegation-policy approval, AI processing consent, connector authorization, action-class consent, and per-action approval. No module owned agreement acceptance. DEC-020 (professional review of the agreement) is **Open**, so the agreement is a draft that must not be used for live acceptance. Identity tenancy, the outbox, the central policy decision, and `ReadinessService` (M1 remainder) do not exist yet.

The user requested M2 consent management on 2026-12-07: versioned legal agreements, the agreement draft, explicit consent recording, acceptance history, revocation, mandatory re-consent, and server-side gates, without UI and without changing authentication.

## Decision

Accepted by the user's request on 2026-12-07.

| Concern | Choice |
|---|---|
| Owner | The Consent module (`src/modules/consent/`) owns legal document versions and their acceptances, in addition to its [existing scope](../domain-modules.md) |
| Document source | Versions are registered in code: `constants/legal-documents.ts` lists each version with kind, version id, status (`draft` or `published`), language, effective date, approval reference, re-consent requirement, required acknowledgements, and a pinned SHA-256 content hash. Text lives in `constants/agreements/` as structured sections |
| Content hash | SHA-256 of the canonical Markdown export produced by `renderLegalDocumentMarkdown`. A test recomputes every hash, so changing registered text fails CI and forces a new version |
| Review copy | [`docs/product/ai-delegation-agreement-draft.md`](../../product/ai-delegation-agreement-draft.md) is the exact export of the current version; a test enforces equality. The internal review checklist moved to [its own document](../../product/ai-delegation-agreement-review-checklist.md) |
| Current version | The latest `published` version whose effective date has passed. Drafts are offered only when `CONSENT_DRAFT_ACCEPTANCE=enabled`, which the environment schema refuses when `NODE_ENV=production`. With no current version every gate denies (`document_unavailable`) |
| Acceptance | `accept` validates a strict Zod input: document kind, version, content hash, acknowledged section ids, and `affirmed: true`. The server rejects anything but the current version and its exact hash, and requires every section in `requiredAcknowledgements`. The record stores the user, version, status, language, hash, acknowledged sections, capture method, server time, and the session reference |
| Re-consent | A version marked `reconsent: "required"` invalidates earlier acceptances once effective (`reconsent_required`). A `not_required` version keeps acceptances of earlier versions back to the last required one. A draft acceptance never satisfies a published version |
| Withdrawal | `revoke` appends a revocation to the latest acceptance. The latest acceptance decides state, so withdrawal closes every gate on the next evaluation; accepting again appends a new acceptance |
| Persistence | `legal_acceptance` and `legal_acceptance_revocation` (migration `0001`), insert-only. Migration `0002` adds triggers that reject `UPDATE`, `DELETE`, and `TRUNCATE`. A composite foreign key binds each revocation to an acceptance of the same user. Foreign keys to `user` are `ON DELETE RESTRICT` until DEC-033 sets retention |
| Gates | `CONSENT_OPERATIONS`: `platform_access`, `external_connection`, `agent_activation`, each requiring `ai_delegation_agreement`. `evaluate` returns `satisfied` with evidence (kind, version, hash, acceptance id) or `denied` with stable reasons. Store failure denies with `consent_store_unavailable`. `requireConsent(operation)` resolves the user from the Better Auth session and throws `ConsentRequiredError`; `requireConsentForUser` serves trusted background callers |
| Scope of a pass | A satisfied gate proves only the legal-agreement input. It grants no connector scope, OAuth authorization, action-class consent, or approval, and it is not readiness |
| Better Auth contract | `toConsentSubject` maps any session shaped `{ user: { id }, session: { id } }` to the consent subject. Consent calls only `getCurrentSession` and `requireSession` from Identity; it changes no auth configuration or table |
| Entrypoints | `server/queries.ts`: `getLegalDocumentForReview`, `exportLegalDocument`, `getMyConsentStatus`, `getMyAcceptanceHistory`. `server/actions.ts`: `acceptLegalDocument`, `revokeLegalAcceptance`. Each returns `ConsentResult` with a stable error code |
| Change events | `consent.legal.accepted` and `consent.legal.withdrawn` go to a `ConsentChangeSink` after the record commits; the default logs JSON. A sink failure never undoes the record. These become `ConsentChanged.v1` when the outbox exists |

## Consequences

- Without `CONSENT_DRAFT_ACCEPTANCE=enabled`, no one can accept the agreement and every gate denies. This is intended until DEC-020 publishes a reviewed version.
- Publishing a reviewed version means adding a registry entry with `status: "published"`, an approval reference, an effective date, its pinned hash, and a regenerated review copy. Registered entries are never edited.
- Records carry `user_id`, not `tenant_id`, because Identity tenancy does not exist. Adding `tenant_id` is a required follow-up when tenant membership lands (M1 remainder).
- `ON DELETE RESTRICT` blocks deleting a user who has consent records. Account deletion must go through a deletion workflow once DEC-033 decides retention.
- Revocation is synchronous for gates, which read current state on every call. Invalidating grants and stopping queued work waits for Execution, Connections, and the outbox.
- No route calls the gates yet. The operational workspace layout, connector start, and readiness composition must call them when they are built.

## Alternatives considered

- **Document versions in a database table.** Rejected for now: code review already controls the text, and the pinned-hash test makes versions immutable without a seeding step.
- **Mutable acceptance rows with a status column.** Rejected: insert-only records give a complete history and let the database enforce immutability.
- **A Better Auth plugin or session hook.** Rejected: authentication belongs to the project owner, and consent does not need to change it.

## Verification

`consent-evaluation.test.ts`, `consent-service.test.ts`, `consent-gates.test.ts`, and `legal-documents.test.ts` cover version selection, re-consent, withdrawal, tampered records, user isolation, store failure, the draft flag, gate denials for every operation, pinned hashes, the word floor, and review-copy parity. `env.test.ts` covers `parseConsentEnv`. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. The migrations were applied to the development database on 2026-12-07.
