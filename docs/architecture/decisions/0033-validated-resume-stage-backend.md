# 0033: Validated resume stage backend (master resume engine)

Status: **Accepted**
Date: 2026-12-09

## Context

Onboarding stage 4, Validated CV, needs at least one valid CV version ([onboarding journey §4](../agent-experience/onboarding-journey.md#4-stages-3-and-4-professional-knowledge-and-validated-cv)). A generated CV is valid only when every claim links to a verified or user-confirmed profile fact and the user approves the rendered version and its hash (FR-025, BR-072, AC-073, AXP-013). On 2026-12-09 the user asked for the backend of this stage only: a reusable resume engine with AI-assisted generation from confirmed profile data, template selection, multilingual content, structured editing, versioning, and approval, built on the existing DeepSeek, AI SDK, Trigger.dev, Drizzle, and UploadThing pieces, with no frontend, no LinkedIn integration, and no new dependency. Later the user asked for Trigger.dev deploys in CI/CD.

DEC-016, DEC-021, DEC-022, DEC-024, DEC-025, DEC-033, DEC-034, and DEC-035 are Open. The uploaded-CV path to stage 4 still needs file preservation (FR-003), which waits for DEC-024 and DEC-025.

## Decision

| Concern | Choice |
|---|---|
| Module | `src/modules/resume/`, the CV-versions part of the CVs and Files owner in [domain modules](../domain-modules.md). It reads the profile only through `professional-profile/server/profile-reads.ts` and AI consent only through `consent/server/inference-queries.ts`. Neither file imports the session layer, so Trigger.dev tasks can load them |
| Master and tailored resumes | The only kind is `master` (`resume_kind` enum). A future opportunity-specific tailored resume adds a kind and its own records; it may read a master version but never changes it, and nothing in the module refers to opportunities |
| Content | `ResumeContent` is structured: holder name (from the account), headline, summary, experiences with description and bullets, education, projects, certifications, skills, languages, links. Every item and text carries a fact reference (`experience:<id>`, `skill:<name>`, `headline`, …) and every text an origin: `fact`, `assisted`, or `edited` |
| Factual consistency | `verifyResumeContent` rejects any item whose structural fields (titles, organizations, dates, levels, URLs) differ from the pinned profile version, any unknown or duplicate reference, fact-origin text not found in its fact, and assisted or edited text that fails `checkClaim`. `checkClaim` compares a text with its source fact: no number, email, URL, or phone that the fact lacks; no tool, skill, or organization from elsewhere in the profile; no escalation of leadership, seniority, ownership, results, or expertise (closed English and French term groups, so faithful translation passes); bounded length. It is a deterministic guard, not a semantic proof |
| Generation | `requestGeneration` pins the current profile version, computes a fingerprint (generator version, profile content hash, template and version, language, assistance, holder name, model id when assisted), and reuses an existing version with the same fingerprint without new work. Otherwise it records a `resume_generation` (one active per user, enforced by a partial unique index; stale after 15 minutes) and dispatches `resume.generate` through `DurableDispatcher` with only the generation id. Dispatch failure fails closed with `generation_unavailable` |
| AI assistance | Optional (`assistance: "ai"`). The `resume_wording` action in `src/lib/ai/actions/resume-wording/` proposes wording in the target language from the profile facts, never the holder's name or persona. Purpose `document_drafting`, data class `profile_facts`. Consent is checked in the onboarding action and rechecked in the worker before inference. Each proposal passes `checkClaim` or is replaced by the fact text, and the rejection is counted and logged. Model errors propagate so Trigger.dev retries; `onFailure` marks the generation failed. AI generations are limited to 10 per user per hour from stored records |
| Templates and languages | Closed, versioned catalog: `classic`, `modern`, `compact` (version 1), differing in section order, accent, and density. Resume languages `en` and `fr` (DEC-027); headings, dates, employment types, language levels, and field-of-study labels are localized; fact text stays as written unless AI assistance translates it |
| Rendering | `renderResumePdf` writes a deterministic PDF 1.4 with the standard Helvetica fonts and WinAnsi encoding, using widths taken from the installed `pdfjs-dist` metrics; no new dependency. Characters outside WinAnsi fall back to their unaccented form or `?`. A render records its SHA-256 file hash, size, and page count; a ready render with the same content fingerprint is reused |
| Storage | `FileStorage` gains `uploadPrivateFile`, implemented with `UTApi.uploadFiles` and `acl: "private"`, attachment disposition. The stored key is never exposed; downloads are signed URLs whose lifetime comes from `RESUME_DOWNLOAD_URL_SECONDS`, and are refused when it is unset (DEC-024 sets no default) |
| Realtime status | Database records are the source of truth (`stage`: queued, composing, assisting, verifying, rendering, storing, ready, failed). Tasks mirror the stage into run metadata, and `getRunAccess` issues a 15-minute public token scoped to reading that one run through the new `RunAccessIssuer` port (`auth.createPublicToken`) |
| Editing and versioning | Versions are immutable (`resume_version`, update trigger in migration `0012`). An edit names its base version and content hash, must target the latest version of the current profile, may reorder, hide, and reword items and change the template, is verified like a generated version, and creates version n+1 with `origin: edited` and its parent. An edit with no change returns the base. The PDF of an edit is rendered by `resume.render` |
| Approval | `approve` needs the version id, its content hash, and the rendered file hash; the version must pin the current profile, its render must be ready, its stored hash must match its content, and its content must verify again. `resume_approval` is append-only by update trigger. Any existing version of the current profile can be approved |
| Onboarding gate | The stage-4 state comes from the latest approval: `approved` (its profile version is current), `invalidated` (the profile changed), or `not_approved`. Stage 4 is derived as completed, invalidated, or not started. Every resume mutation in `src/modules/onboarding/server/actions.ts` requires all earlier stages to be finished (`stage_locked`) |
| Tenant isolation | Every query and command is scoped by the trusted user id from the session; task payloads hold only opaque ids; another user's ids answer `not_found` |
| Tasks | `src/trigger/resume/generate.ts` (`resume.generate`) and `render.ts` (`resume.render`), thin `schemaTask` adapters. `trigger.config.ts` copies `src/lib/ai/actions/**/prompt.md` into the build and sets `legacyDevProcessCwdBehaviour: false`, so prompts load from the working directory in tasks |
| CI/CD | New `Trigger` job on `main`, after `Migrate`, runs `npm run trigger:deploy -- --env prod --external-id <commit>` with the `production` environment secret `TRIGGER_ACCESS_TOKEN`. `Deploy` now waits for it, so the web application never dispatches to a task that is not deployed. This supersedes "`trigger deploy` is not part of CI" in [ADR 0031](0031-trigger-dev-setup-and-dispatch-port.md) |

## Consequences

- Migrations `0011_resume` and `0012_resume_immutability` must be applied before the code that uses them. They were generated but not applied in this change.
- Stage 4 has no screen yet. `AVAILABLE_ONBOARDING_STAGES` is unchanged, so after stage 3 the onboarding view still shows the pending screen.
- The uploaded-CV path to stage 4 is not built: the CV import discards the file ([ADR 0030](0030-cv-import-and-optional-profile-sections.md)). "Approval of an existing resume" means approving any existing generated or edited version.
- Rendering and AI assistance need private storage and private inference. Until DEC-024 and DEC-021, DEC-022, DEC-034, DEC-035 are resolved, generation can complete only where an operator has configured them; without storage the render fails with `storage_unconfigured` and approval stays impossible.
- The claim guard can reject a faithful wording (the fact text is then used) and cannot detect every semantic inflation; approval by the user remains the final check.
- Resume records are deleted with the user (cascade); retention stays Open (DEC-033). Stored PDFs are not yet deleted from UploadThing when a user is deleted.
- A Trigger.dev environment key in GitHub is a new production secret; `npm run check` still needs no secret.

## Alternatives considered

- **A PDF library (`pdf-lib`, `@react-pdf/renderer`, a headless browser).** Rejected: the user excluded unnecessary dependencies, and two-font text layout for English and French needs only the standard fonts.
- **Running generation with `after()` as the CV import does.** Rejected: the user asked for Trigger.dev, and rendering plus storage should survive a web process restart.
- **Free-form model output rendered directly.** Rejected by AXP-013: the model only proposes wording for referenced facts; structure comes from the facts.
- **Allowing edits to add claims.** Rejected: new facts belong in the profile (stage 3), which then invalidates the approved resume.
- **One table holding resume and generation state.** Rejected: versions are immutable; job state changes.

## Verification

`claim-guard.test.ts`, `resume-content.test.ts`, `resume-pdf.test.ts`, `resume-service.test.ts`, and `resume-boundaries.test.ts` cover the claim rules, composition, verification, assisted wording with rejections, edits, deterministic PDF output read back with `pdfjs-dist`, fingerprint reuse, durable dispatch with opaque payloads, consent rechecks, profile changes, storage failures, hash-bound approval, gate invalidation, cross-user denial without existence leaks, signed downloads, run-scoped tokens, and module boundaries. `run-access.test.ts`, `uploadthing-storage.test.ts`, `file-storage.test.ts`, and `onboarding-progress.test.ts` cover the new port pieces and stage derivation. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. No DeepSeek, UploadThing, or Trigger.dev account was contacted, and the migrations were not applied.
