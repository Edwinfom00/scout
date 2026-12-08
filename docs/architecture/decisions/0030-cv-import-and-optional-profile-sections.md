# 0030: CV import and optional profile sections

Status: **Accepted**
Date: 2026-12-08

## Context

The professional profile ([ADR 0028](0028-professional-profile-stage.md)) held a headline, roles, education, and skills, and left CV extraction (FR-003) out of scope. On 2026-12-08 the user asked to extract a CV PDF into the profile as a background job, inside Scout and without an external parsing service, for every section rather than only skills. They also asked for projects and the other common CV sections, hidden by default and shown below the existing sections as flowing blocks, not a fixed table.

The user's package `@edwinfom/resume-intel` 0.2.1 was evaluated first. It calls `generateObject` from `ai@^4` with `zod@^3` schemas, so it rejects the `v4` model specification of `@ai-sdk/deepseek` under Scout's `ai@7`. It does not export its PDF step separately, and it brings native canvas and OCR dependencies into the image. The user chose to rebuild its approach inside Scout instead.

The Trigger.dev adapter is not built (M1 remainder, DEC-016 Open). File storage (DEC-024) and malware scanning with parser isolation (DEC-025) are Open. The AI processing notice already discloses `profile_extraction` on `cv_text` to DeepSeek. The user chose an in-application job that never stores the file.

## Decision

| Concern | Choice |
|---|---|
| Profile sections | Facts gain `summary` (up to 2,000 characters), `projects` (name, role, link, start and end month, summary, up to 10 skills; up to 15), `languages` (name, level `native`, `fluent`, `professional`, `conversational`, or `basic`; up to 12), `certifications` (name, issuer, issue and expiry month, credential link; up to 20), and `links` (up to 6). All are optional and default to empty, so earlier versions and drafts still parse. A link's kind (`linkedin`, `github`, `portfolio`, `website`) is derived on the server from its host. URLs are normalized and only `http` and `https` with a host are accepted (`invalid_url`). New blocking codes cover dates in the future, ends before starts, expiry beyond 50 years, and duplicates. Origin gains `cv_import` |
| Content hash | Empty optional sections are left out of the hash, so a profile confirmed before this change and confirmed again unchanged records no new version. Stored versions without the new keys are read with empty sections |
| Interface | Optional sections are hidden until they have content or the user opens them from "Add more to your profile" chips below Skills. Opened sections render in place: summary as a text area, languages and links as inline rows, projects and certifications as reorderable lists with creation dialogs that reuse the role dialog shell |
| PDF reading | `pdfjs-dist` 6 (Apache-2.0), loaded on the main thread with XFA and font loading off, reads up to 10 pages of a PDF of at most 5 MB whose signature is in the first kilobyte. A layout step rebuilds reading order: it finds a vertical gutter from line coverage, tolerates a few full-width lines, keeps right-aligned date columns on their row, and reads left columns before right ones. Link annotations are collected. Text is NFKC-normalized and capped at 30,000 characters. Fewer than 120 non-space characters is `no_text_layer`. There is no OCR |
| Minimization | Before any model call, emails and phone numbers are removed and each URL becomes a `[link-N]` placeholder. The model can only return a link by placeholder, which Scout maps back. Profile links come from annotations and text without a model: LinkedIn, GitHub, and portfolio hosts from anywhere, other sites only from the first 800 characters |
| Extraction | Seven assistant AI actions (`cv_profile`, `cv_experiences`, `cv_education`, `cv_skills`, `cv_projects`, `cv_languages`, `cv_certifications`) share one rulebook and a prompt per section in `src/lib/ai/actions/cv-import/`. They run three at a time with a 90-second timeout each. Output tokens come from the optional `PROFILE_CV_IMPORT_MAX_OUTPUT_TOKENS` (64 to 8,192), falling back to `PROFILE_ASSIST_MAX_OUTPUT_TOKENS`. The center gains per-action `timeoutMs` and `maxOutputTokens` overrides |
| Grounding | Roles and education reuse the ADR 0028 grounding and also require a title and organization, or a qualification and institution. Names, issuers, skills, and languages must appear in the CV text. Paragraphs are kept only when their figures appear in the CV and at least 70% of their significant words do. A language level is kept only when a matching term (including CEFR codes) appears next to that language. Expiry months may be in the future; other months may not. Each section is deduplicated and capped at the profile limit |
| Job | Table `profile_cv_import` (migration `0010`): one row per user with status `reading`, `extracting`, `ready`, or `failed`, per-section progress (`pending`, `done`, `empty`, `failed`, with a count), the grounded proposal, and a failure code. A start claims the row with one upsert that succeeds only when no import is active or the active one has not moved for 5 minutes. The work runs after the response with `after()` in the same process. The file and its text are kept only in memory during the run and are never written. Updates are fenced by job id and status, so a dismissed or replaced job stops writing. A stalled job is reported as `interrupted`. A finished job is deleted when the user applies or discards it, or 24 hours after it started |
| Gate and limits | The Onboarding action `startCvImport` checks private inference for `profile_extraction`, DeepSeek, `cv_text` before reading the file, then validates size and signature. One import counts against a separate per-user hourly budget of `PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR`. Server Action bodies are limited to 6 MB |
| Review | The stage polls the job every 1.5 seconds while it runs. A drop zone at the top of the stage becomes live section progress, then a review grouped by section. Each item is marked new, already in the profile, past the section limit, or replacing text the user wrote, and roles missing a date are flagged. New items are preselected. Applying merges the chosen items into the form with origin `cv_import` and discards the job. Nothing is stored in the profile until the user confirms it |
| Events | `professional_profile.cv_import.started`, `.ready`, `.failed`, and `.section_failed` carry ids, counts, codes, and error class names only |

## Consequences

- FR-003 is met only in part: Scout extracts structured facts and requires review, but it does not preserve the source file, as the user chose. Preserving it needs DEC-024 and DEC-025.
- The parser runs in the web process with size, page, and text limits but no sandbox. DEC-025 stays Open, and production use is blocked anyway while DEC-021 and DEC-022 keep the AI notice a draft.
- A process restart loses a running import. The user sees `interrupted` and uploads the file again. Moving the job to Trigger.dev later needs file storage the worker can reach.
- Scanned CVs are refused with a clear message until OCR is decided.
- Optional sections enlarge the profile that CV generation (stage 4) can pin; facts keep their ids where they have them.

## Alternatives considered

- **Use `@edwinfom/resume-intel` 0.2.1.** Rejected: it does not work with `ai@7` models without a fragile adapter and nested `ai@4`, and it adds native dependencies. Upgrading the package to `ai@>=5` and `zod@4` and exporting its text step would allow reuse later.
- **Trigger.dev task.** Deferred: the adapter and plan (DEC-016) are open, and the worker would need the stored file.
- **Store the PDF in Postgres.** Rejected by the user: it would hold raw CVs without an accepted retention or scanning decision.
- **One model call for the whole CV.** Rejected: one schema for every section exceeds practical output limits, and one failure would lose everything. Per-section calls fail independently.
- **A fixed table of all sections.** Rejected by the user in favor of hidden sections that open below.

## Verification

`cv-layout.test.ts`, `cv-pdf.test.ts` (real PDFs built in the test, read by `pdfjs-dist`), `cv-redaction.test.ts`, `cv-grounding.test.ts`, `cv-import-service.test.ts`, `profile-sections.test.ts`, `cv-import-merge.test.ts`, and the extended `profile-boundaries.test.ts` and `assistant-ai.test.ts` cover the layout, limits, redaction, grounding, job lifecycle, cancellation, interruption, retention, content-free events, section rules, hash stability, merge, the consent gate order, and the timeout override. Migration `0010` was applied to the development database, and the repository's claim, fencing, progress merge, and replacement were checked there with a throwaway row. A synthetic two-column French CV was imported end to end against DeepSeek in about 4 seconds with every section filled and every value grounded. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass.
