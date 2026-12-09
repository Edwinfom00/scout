# 0035: Validated resume stage screen and independent Trigger.dev deploys

Status: **Accepted**
Date: 2026-12-09

## Context

The resume engine ([ADR 0033](0033-validated-resume-stage-backend.md), [ADR 0034](0034-resume-design-and-pdf-layout-engine.md)) had no screen, so onboarding stopped after stage 3. On 2026-12-09 the user asked to integrate it into the Validated Resume step: generation from the confirmed profile, template and language selection, live generation status, PDF preview, editing, regeneration, explicit approval, both approving an existing resume and generating a new one, and server-side completion, reusing the existing AI SDK, AI Elements, Trigger.dev, and resume design, with no unnecessary model calls. The user then asked that the Trigger.dev deploy in CI/CD never affect the Dokploy deployment.

AI Elements is installed only as an agent skill; no AI Elements component exists in `src/`, and `@trigger.dev/react-hooks` is not a dependency. DEC-024 and DEC-025 are Open, so an uploaded CV file is still not stored ([ADR 0030](0030-cv-import-and-optional-profile-sections.md)).

## Decision

| Concern | Choice |
|---|---|
| Stage | `validated_cv` joins `AVAILABLE_ONBOARDING_STAGES`. `OnboardingView` renders `ResumeStage` when it is the current stage. `NextStagePending` shows the approved-version receipt with "Review resume" and locks step 06 |
| Overview | `getOnboardingOverview` loads the master resume overview (it replaces the separate gate read), the resume wording state (`available`, `consent_required`, `not_configured`, from `isResumeAssistConfigured` and the `document_drafting` inference gate), and a default resume language from the interface locale |
| Fact catalog | `MasterResumeOverview.factContent` is the fact-only composition of the current profile (`assistance: "none"`, no model call). The editor uses it to offer items left out of a version and their fact wording |
| Generation | `ResumeSetupForm` picks template (first version only), language, and optional wording help, then calls `generateMasterResume`. Fingerprint reuse returns an existing version with no new work; the screen then shows that version |
| Live status | While a generation or render is active, `useMasterResume` re-reads the database-backed overview every 1.5 s (`RESUME_POLL_INTERVAL_MS`), as the CV import does. Stages come from the generation record. The run-scoped token of ADR 0033 stays unused by the browser, because no realtime client is installed |
| Preview | `GET /api/resume/versions/[versionId]/preview` (handler in `onboarding/server/resume-preview.ts`) re-renders the owner's version deterministically with `renderResumePdf(content, createdAt)` and serves it inline, `private, no-store`, `nosniff`, with `X-Resume-File-Hash`. When a stored render is ready and its hash differs, it answers `409 hash_mismatch`, so the preview is byte-identical to the file being approved. It works before storage succeeds, so a version can be reviewed even when approval is not yet possible |
| Template preview | Each design card in `ResumeTemplatePicker` shows page 1 of the confirmed profile in that design and the chosen language. `GET /api/resume/templates/[templateKey]/preview?language=` composes fact-only content (`assistance: "none"`, no model call, no version stored) and draws the same layout as the PDF as an SVG (`resume-svg.ts`), served `private, no-store` with a `default-src 'none'` CSP and shown as an image, because mobile browsers do not render PDFs in frames. On small screens the cards scroll horizontally |
| Editing | `ResumeEditorSheet` rewords headline, summary, experience descriptions and bullets, and project descriptions; includes, excludes, and reorders items. `resume-edit-values.ts` maps a version and the fact catalog to form values and back to `resumeEditSchema` input, and maps server claim issues back to fields. A design switch is an edit that changes only the template, so edits survive and no model is called |
| Edit base | An edit may start from any version of the current profile, not only the latest; the new version number is latest + 1 and its parent is the base. Conflicts are still detected by the base content hash and the unique version number. This amends ADR 0033, which allowed only the latest version, because a reused earlier version could otherwise not be edited |
| Approval | The version panel requires an explicit "I reviewed this PDF" check, then sends the version id, content hash, and stored file hash. Server rules are unchanged: current profile, ready render, matching hashes, content verifies again, stage unlocked. Any version of the current profile, including an earlier one from the history list, can be approved |
| Existing resume | "Approving an existing resume" means approving an existing generated or edited version. A CV imported in stage 3 contributes only the facts the user merged into the profile; its file is discarded and cannot be approved until DEC-024 and DEC-025 allow storing uploads |
| Profile changes | The stage links to the profile editor. A new profile version invalidates the approval (ADR 0033), and the stage shows that the resume must be generated and approved again |
| UI reuse | Persona accent and `AgentAvatar` from stage 3, shadcn primitives, and the CV import progress pattern. No AI Elements component is added: the stage streams no tokens, and adding the registry would be a new dependency |
| CI/CD | `Deploy` needs only `Image` and `Migrate`. `Trigger` still runs after `Migrate`, in its own non-cancelling concurrency group, and its failure never blocks or changes the Dokploy deployment. This supersedes "`Deploy` now waits for it" in ADR 0033 |

## Consequences

- If the `Trigger` job fails or lags, the new web release dispatches `resume.generate` and `resume.render` to the previously deployed task version. Task payloads are opaque ids, so that stays compatible; a change that breaks payload compatibility must keep the old shape until the tasks deploy.
- The preview renders in the web process on every request. Rendering is dependency-free and small; a cache can be added later without changing the contract.
- A renderer version change makes the preview of an older stored render answer `409` until it is rendered again.
- Without private storage the stage shows the preview but approval stays impossible (`storage_unconfigured`), as ADR 0033 states.
- Downloads still need `RESUME_DOWNLOAD_URL_SECONDS`; without it the button reports that downloads are unavailable.

## Alternatives considered

- **Trigger.dev realtime in the browser (`@trigger.dev/react-hooks`).** Rejected for now: a new dependency, and the database already holds the stage.
- **Embedding the signed UploadThing URL.** Rejected: files are stored with attachment disposition, signed URLs need DEC-024's lifetime, and the key must not reach the browser.
- **Regenerating to change the design.** Rejected: it would discard edits and could call the model again.
- **Storing the imported CV to approve it as is.** Rejected: it would resolve DEC-024 and DEC-025 by implementation.

## Verification

`resume-service.test.ts` covers edits from an earlier version, byte-identical previews, previews before storage, preview hash mismatch, cross-user and invalid preview requests, and the fact catalog. `resume-edit-values.test.ts` covers form values, edit input, design-only edits, issue mapping, and form validation. `onboarding-progress.test.ts` covers stage 4 availability. `messages.test.ts` checks English and French parity. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass.
