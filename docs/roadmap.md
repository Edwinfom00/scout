# Roadmap and milestone tracker

Status: **Established** for completed milestones and gate definitions. M1.1 to M1.12, M2.1 to M2.19, M3.1, and M3.2 were explicitly requested and are complete. The rest of M1, M2, and M3, and milestones M4–M6, are **Proposed** and not authorized: each starts only on an explicit request. Last updated by M3.2 on 2026-12-15.

Gates are measurable: every item is a decision accepted in the [decision register](decision-register.md), an acceptance criterion with passing evidence, or a stated measurement. "Pass" for an acceptance criterion means automated tests or recorded evidence in the milestone's verification notes.

## M0: Definition

M0 defines Scout in documentation and decision records. It adds no application code, dependency, provider account, database object, job, deployment, or infrastructure.

| Milestone | Scope | Sources | Decision records | Status |
|---|---|---|---|---|
| M0.1 | Product baseline, requirements, journeys, rules, delegation policy, MVP scope, validated stack | [Product](product/README.md) | [0001](architecture/decisions/0001-validated-application-stack.md) | Complete |
| M0.2 | Boundaries, modules, tenancy, messaging and execution, providers and deployment, conventions | [Architecture](architecture/README.md) | 0002–0006 | Complete |
| M0.3 | Persistent intelligence | [Intelligence](architecture/intelligence/README.md) | [0007](architecture/decisions/0007-persistent-intelligence-and-context-compilation.md) | Complete |
| M0.4 | Discovery infrastructure | [Discovery](architecture/discovery/README.md) | [0013](architecture/decisions/0013-discovery-retrieval-stage-bindings.md) (Proposed, added in audit) | Complete |
| M0.5 | Agent runtime and missions | [Agent runtime](architecture/agent-runtime.md) | [0008](architecture/decisions/0008-persistent-agent-runtime-and-missions.md) | Complete |
| M0.6 | Trust and security | [Trust and security](architecture/trust-security/README.md) | [0009](architecture/decisions/0009-trust-permissions-and-security-recovery.md) | Complete |
| M0.7 | Economics and resource management | [Economics](architecture/economics/README.md) | [0010](architecture/decisions/0010-economics-quotas-and-resource-governance.md) | Complete |
| M0.8 | Integrations | [Integrations](architecture/integrations/README.md) | [0011](architecture/decisions/0011-provider-agnostic-integration-architecture.md) | Complete |
| M0.9 | Not found in the repository or its history | None | None | **Open** (DEC-001) |
| M0.10 | Agent identity and experience | [Agent experience](architecture/agent-experience/README.md) | [0012](architecture/decisions/0012-agent-identity-persona-and-experience.md) | Complete |
| M0 audit | Final documentation audit | [M0 readiness review](m0-readiness-review.md), [decision register](decision-register.md) | 0013 | Complete |

### M0 exit gate

| # | Gate | Measure | State |
|---|---|---|---|
| 1 | M0.9 resolved | DEC-001 Accepted | Not met |
| 2 | Contradictions resolved | Every row in readiness review §1 is Resolved; DEC-002 and DEC-003 Accepted | Not met (C1, C4, C9 pending) |
| 3 | Unresolved decisions tracked | Every **Open** or **Proposed** statement in `docs/` maps to a DEC entry; audit sample finds none missing | Met (2026-12-07 audit) |
| 4 | Dependencies recorded | Every library or provider named for use has an Accepted or Proposed ADR | Met (ADR 0013 added) |
| 5 | Documentation integrity | Zero broken relative links or anchors in `docs/`; every durable document linked from an index | Met (2026-12-07) |
| 6 | Documentation only | Repository contains only documentation, `LICENSE`, `README.md`, `AGENTS.md`, `CLAUDE.md` | Met at the M0 audit; superseded by the explicit M1.1 request (2026-12-07) |
| 7 | Accountability | Each DEC entry blocking M1 or M2 has a named accountable person (recorded outside the repository) | Not met |

**M0 state: not closed.** Gates 1, 2, and 7 remain. They do not block M1.1, which the user requested explicitly.

## M1–M6: Implementation (Proposed)

Each milestone lists entry decisions that must be **Accepted** before it starts and exit gates that must pass before it is marked complete. Milestones M2–M6 are the [MVP delivery slices](product/mvp-scope.md#proposed-delivery-slices) 1–5. A later milestone never weakens an earlier gate.

### M1: Foundation

Scope: repository and tooling initialization; CI; Identity (account, tenant, persistent agent in `provisioned`); tenant-scoped repositories; transactional outbox and inbox; Trigger.dev adapter; central policy decision that denies by default; `ReadinessService` (always not ready until M2 gates exist); kill switch; audit sink; SSE projection with cursor replay. Excluded: tenant-private inference, uploads, connectors, job sources, persona, conversation.

| Entry | DEC-010 to DEC-019 Accepted; M1 explicitly requested |
|---|---|

| Exit gate | Measure |
|---|---|
| Build and boundaries | CI on the default branch runs type check, lint, tests, and build; dependency checks show 0 violations of ARC-002, ARC-003, ARC-004 |
| Tenancy | ARC-010 to ARC-013 pass; cross-tenant read, write, event, job-payload, and realtime tests: 100% denied without existence leaks (ARC-012, SEC-020 subset) |
| Determinism and fail-closed | ARC-020, ARC-025, SEC-001, SEC-002, SEC-005 pass; every unconfigured policy input yields a stable deny reason |
| Durable messaging | ARC-030, ARC-031, ARC-034, ARC-035 pass, including duplicate delivery and worker interruption |
| Controls | ARC-054 and SEC-015: kill switch stops autonomous work without a deployment |
| Secrets | ARC-050 and INT-012: secret scan of logs, events, task payloads, and SSE finds 0 |
| Developer documentation | [Development](development/README.md) lists exact commands; a clean checkout passes them |

### M1 progress

| Slice | Scope | Entry | State |
|---|---|---|---|
| M1.1 | Project initialization: Next.js, TypeScript, Tailwind CSS, shadcn/ui, Zod environment validation, Neon and Drizzle client and migration tooling, ESLint, `lint`, `typecheck`, `build`, and `check` scripts. No authentication, onboarding, agent runtime, product feature, table, test runner, or CI | Explicit request; DEC-010, DEC-013, DEC-014 (Zod), and [ADR 0014](architecture/decisions/0014-ui-styling-and-component-foundation.md) Accepted 2026-12-07 | **Complete** 2026-12-07 |
| M1.2 | Tests and CI: Vitest unit tests, GitHub Actions `Verify` workflow (lint, type check, test, build) | Explicit request; DEC-011 and DEC-012 Accepted 2026-12-07 | **Complete** 2026-12-07 |
| M1.3 | Better Auth server: Google and GitHub sign-in, Drizzle auth tables and migration, database rate limiting, security-event hooks, session helpers. Migration applied to the development database. No client, UI, or tenant membership | Explicit request; DEC-017 sign-in methods Accepted 2026-12-07 ([ADR 0016](architecture/decisions/0016-better-auth-server-and-social-sign-in.md)) | **Complete** 2026-12-07 |
| M1.4 | Email OTP sign-in on the server: `emailOTP` plugin, `AuthOtpMailer` port with a development console sender, unused OTP endpoints disabled. No email provider, client, or UI | Explicit request; DEC-017 amended ([ADR 0017](architecture/decisions/0017-email-otp-sign-in.md)) | **Complete** 2026-12-07 |
| M1.5 | Password sign-in and recovery on the server: email and password without sign-up, password reset by emailed code, sessions revoked on reset, link-based reset disabled. No client or UI | Explicit request; DEC-017 amended ([ADR 0018](architecture/decisions/0018-password-sign-in-and-recovery.md)) | **Complete** 2026-12-07 |
| M1.6 | Email templates: nine React Email templates in `src/emails/` registered in `src/lib/email/templates.ts`, and a local preview on port 3003. No template wired to a flow | Explicit request ([ADR 0019](architecture/decisions/0019-email-templates-and-preview.md)) | **Complete** 2026-12-07 |
| M1.7 | Authentication UI: `(auth)` route group with sign-in, email-code sign-in, registration by code, and password set or reset, connected to `/api/auth` through the Better Auth client; Scout field panel; form and button rules | Explicit request ([ADR 0020](architecture/decisions/0020-authentication-ui-and-forms.md)) | **Complete** 2026-12-07 |
| M1.8 | Interface localization and theme: English and French with `next-intl` locale routing, translated auth copy, language and theme switchers in the auth header, field panel following the theme | Explicit request; DEC-027 interface localization Accepted ([ADR 0021](architecture/decisions/0021-interface-localization-and-theme.md)) | **Complete** 2026-12-07 |
| M1.9 | Authentication code delivery: `resendOtpMailer` sends sign-in and password-reset codes through Resend with the `sign-in-code` and `password-reset-code` templates whenever the email variables are set | Explicit request ([ADR 0022](architecture/decisions/0022-resend-delivery-for-authentication-codes.md)) | **Complete** 2026-12-07 |
| M1.10 | Container image and delivery: standalone Next.js `Dockerfile`, `/api/health` with the release identifier, and `CI` jobs `Image` (GHCR), `Migrate`, and `Deploy` (Dokploy webhook, then release check) | Explicit request; DEC-015 Accepted for hosting ([ADR 0024](architecture/decisions/0024-container-image-and-dokploy-delivery.md)) | **Complete** 2026-12-07 |
| M1.11 | Trigger.dev setup: project `scout`, pinned SDK, build, and CLI `4.9.4`, `trigger.config.ts`, the `DurableDispatcher` port with its Trigger.dev adapter, in-memory fake, and payload helpers in `src/lib/trigger/`, optional `TRIGGER_SECRET_KEY`. No task, outbox, or dispatch from any module | Explicit request ([ADR 0031](architecture/decisions/0031-trigger-dev-setup-and-dispatch-port.md)). DEC-016 stays Open | **Complete** 2026-12-09 |
| M1.12 | UploadThing setup: `uploadthing` `7.7.4` and `@uploadthing/react` `7.3.3`, optional `UPLOADTHING_TOKEN`, the `FileStorage` port with its UploadThing adapter and in-memory fake, a private upload route builder with a session authorizer, `/api/uploadthing` failing closed with `503`, typed client components, SSR config component, and Tailwind v4 styles. No upload route, artifact table, or reconciliation | Explicit request ([ADR 0032](architecture/decisions/0032-uploadthing-setup-and-file-storage-port.md)). DEC-024 and DEC-025 stay Open | **Complete** 2026-12-09 |
| M1 remainder | Identity (tenant membership, persistent agent, recovery methods), tenant-scoped repositories, outbox and inbox, Trigger.dev use through the dispatch port, policy, `ReadinessService`, kill switch, audit sink, SSE | DEC-015 to DEC-019 Accepted; explicit request | Not started |

M1.12 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. No UploadThing account or token was used, so private-ACL rejection on a free plan is documented but not observed.

M1.11 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. A temporary task built into a local `trigger dev` worker in the `scout` project and was then deleted. No task is deployed.

M1.1 verification (2026-12-07, Node.js 24.12.0, npm 11.6.2): `npm run lint`, `npm run typecheck`, and `npm run build` pass. Running Drizzle Kit without `DATABASE_URL`, or with a non-Postgres URL, fails with a named validation error. With a valid URL it reports no schema files, as expected. No database, provider account, or deployment was created.

M1.2 verification (2026-12-07): `npm run test` passes the environment-validation unit tests locally. The first CI run follows the push.

M1 exit gates: the CI part of "Build and boundaries" is in place, but dependency-boundary checks (ARC-002 to ARC-004) are not. The [Development](development/README.md) gate is met if a clean checkout passes `npm run check` in CI. Every other gate remains.

### M2: Onboarding, profile, CV, geography

| Entry | DEC-020 to DEC-035 Accepted (includes blockers B1–B4) |
|---|---|

| Exit gate | Measure |
|---|---|
| Gates enforced | AC-001 to AC-007, ARC-182, ARC-223, SEC-010, SEC-011, AXP-010 pass; 0 activations without every gate in tests |
| AI consent and inference | AC-072, ARC-224, AXP-011, AXP-012, INT-046, INT-037 pass |
| Persona | AC-070, AC-071, AXP-001 to AXP-008, ARC-220 to ARC-222 pass, including metamorphic tests across all presets |
| CVs | AC-002, AC-003, AC-073, AXP-013, SEC-021, SEC-024, INT-043 to INT-045 pass |
| Geography | AC-004, AC-074, AXP-014, ARC-122, INT-053 pass |
| Activation and accessibility | AC-075, AXP-015 to AXP-017 pass; accessibility audit meets the DEC-029 target |
| End to end | A new user completes onboarding in staging with the reviewed agreement and reaches `ready` |

### M2 progress

| Slice | Scope | Entry | State |
|---|---|---|---|
| M2.1 | Consent management for legal agreements: versioned document registry with pinned content hashes, the AI Delegation Agreement `0.1.0-draft` (23 sections, 6,654 substantive words), affirmative acceptance with required acknowledgements, append-only acceptance and withdrawal history, re-consent on material versions, export, and server-side gates for `platform_access`, `external_connection`, and `agent_activation`. Tables, migrations, domain service, validation, queries, actions, and a Better Auth session contract. No UI, no change to authentication, no connector or action-class consent | Explicit request ([ADR 0023](architecture/decisions/0023-legal-agreement-consent-and-gates.md)). DEC-020 stays Open, so the draft cannot be accepted in production | **Complete** 2026-12-07 |
| M2.2 | Onboarding shell and stage 0: `(onboarding)` route with step rail and progress, base privacy notice `0.1.0-draft` as Consent kind `privacy_notice` (migration `0003`), acknowledgement through the Consent service, progress derived from owner records, `/` redirecting to onboarding or sign-in, sign out. Tenant and agent provisioning, a stored progress table, and stages 1 to 10 are excluded | Explicit request ([ADR 0025](architecture/decisions/0025-onboarding-shell-and-base-notice-stage.md)). DEC-036 stays Open, so the notice cannot be acknowledged in production | **Complete** 2026-12-08 |
| M2.3 | Onboarding stage 1, AI consent: AI processing notice `0.1.0-draft` with a structured disclosure (DeepSeek, data classes, purposes), append-only `ai_processing_consent_decision` table (migrations `0004`, `0005`) recording granted or declined, re-decision on material versions, decision screen with nothing preselected, receipts, and change of decision. No `inference.private` gate, no inference, no stages 2 to 10 | Explicit request ([ADR 0026](architecture/decisions/0026-ai-processing-consent-stage.md)). DEC-021 and DEC-022 stay Open and DEC-023 Proposed, so the notice cannot be offered in production | **Complete** 2026-12-08 |
| M2.4 | Onboarding stage 2, meet your agent: new Agent Persona module with closed catalogs (ADR 0015 avatars; provisional presets, palette, and name limit pending DEC-028; conversation languages `en` and `fr`), server-side name and catalog validation with stable codes, immutable `agent_persona_version` table (migrations `0006`, `0007`), live preview with the introduction template, receipt and edit. No activation, `active` state, preset evaluation, or inference | Explicit request ([ADR 0027](architecture/decisions/0027-agent-persona-stage.md)); DEC-027 amended for conversation languages. DEC-028 and DEC-029 unchanged | **Complete** 2026-12-08 |
| M2.5 | Onboarding stage 3, professional profile: new Professional Profile module with immutable `professional_profile_version` (migrations `0008`, `0009`), facts with origin and `user_confirmed` verification, server-side blocking checks with stable codes, content hash, draft persisted on the device with zustand, and an AI "Describe a role" proposal (DeepSeek through the Vercel AI SDK) grounded against the description, behind the first `inference.private` gate and off unless configured; Velo-style creation dialogs for roles and education with "Describe" built in, AI skill suggestions, and location and field-of-study search modals (new Geography module with a bundled GeoNames city list). No CV upload or extraction, no conversational capture, no stages 4 to 10 | Explicit request ([ADR 0028](architecture/decisions/0028-professional-profile-stage.md)). DEC-021, DEC-022, DEC-034, and DEC-035 stay Open, so the AI path cannot run in production | **Complete** 2026-12-08 |
| M2.6 | CV import and optional profile sections: summary, projects, languages, certifications, and links (hidden until opened, shown below Skills); in-application CV PDF import with `pdfjs-dist` and column-aware layout, contact redaction, seven grounded per-section DeepSeek actions, a `profile_cv_import` job (migration `0010`) run with `after()` and polled by the stage, live section progress, and a review that merges chosen items into the form. The file is never stored. No OCR, no Trigger.dev, no CV storage or generation | Explicit request ([ADR 0030](architecture/decisions/0030-cv-import-and-optional-profile-sections.md)). DEC-016, DEC-021, DEC-022, DEC-024, DEC-025, and DEC-035 stay Open, so the import cannot run in production | **Complete** 2026-12-08 |
| M2.7 | Onboarding stage 4 backend, validated resume: new Resume module with an immutable, versioned master resume (migrations `0011`, `0012`) built only from the pinned confirmed profile, fact references on every item, a deterministic claim guard, optional AI wording (DeepSeek through the AI SDK, purpose `document_drafting`) with consent rechecked in the worker, closed templates `classic`, `modern`, `compact`, English and French, fingerprint reuse, structured edits as new versions, a dependency-free PDF renderer, private UploadThing storage with signed downloads, Trigger.dev tasks `resume.generate` and `resume.render` with run-scoped realtime tokens, hash-bound approval, the stage-4 gate with invalidation on profile change, and a `Trigger` deploy job in CI. No UI, uploaded-CV path, LinkedIn, or tailored resume | Explicit request ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md)). DEC-016, DEC-021, DEC-022, DEC-024, DEC-025, DEC-033, DEC-034, and DEC-035 stay Open, so the stage cannot complete in production | **Complete** 2026-12-09 |
| M2.8 | Resume design: Resume Tailor's measured design reproduced as `classic` version 2 on a new generic PDF layout engine (styled runs, keep-together pagination, links), declarative template design tokens, italic font, link annotations, document language and author metadata, renderer version 2, modern and compact as variants. No dependency, migration, or frontend change | Explicit request ([ADR 0034](architecture/decisions/0034-resume-design-and-pdf-layout-engine.md)) | **Complete** 2026-12-09 |
| M2.9 | Onboarding stage 4 screen, validated resume: `validated_cv` available; generation with template, language, and optional AI wording; live status read from the database every 1.5 s; inline PDF preview byte-identical to the approved file (`/api/resume/versions/[versionId]/preview`); structured editor (reword, include, reorder) and design switch as edits; edits from any version of the current profile; version history; explicit, hash-bound approval of any current-profile version; invalidation banner and profile edit link; approved receipt. CI `Deploy` no longer waits for `Trigger`. No new dependency, migration, or uploaded-CV storage | Explicit request ([ADR 0035](architecture/decisions/0035-validated-resume-stage-screen.md)). DEC-016, DEC-021, DEC-022, DEC-024, DEC-025, DEC-033, DEC-034, and DEC-035 stay Open, so the stage cannot complete in production | **Complete** 2026-12-09 |
| M2.10 | Onboarding stage 5 backend, geographic targeting: Geography module's first record, immutable `geographic_target_version` (migrations `0013`, `0014`) with work arrangements, multiple included places (country, region, city, or map point with radius) with priorities and per-place arrangements, exclusions, remote-eligible countries, relocation, declared work authorization, and unknown-sponsorship handling; Zod validation and server-side place resolution with stable issue codes; a provider-independent `PlaceDirectory` port with a local adapter over bundled GeoNames data (cities, 250 countries, 3,865 regions) and an in-process cache; authenticated actions, the stage-5 gate in progress, MapLibre-ready GeoJSON, and the `geography-fit.1` prefilter and fit contracts for Discovery and Matching. No map UI, tile source, external geocoder, spatial extension, or new dependency | Explicit request ([ADR 0037](architecture/decisions/0037-geographic-targeting-stage-backend.md)). DEC-026, DEC-029, DEC-033, DEC-045, and DEC-049 stay Open | **Complete** 2026-12-09 |
| M2.11 | Onboarding stage 5 screen, geographic targeting: MapLibre GL JS globe with no tile server (Natural Earth country shapes served from `/api/geography/country-shapes`, graticule, radius areas), country selection, pins with radii, radar markers, search on bundled GeoNames, destinations with priorities and per-place arrangements, avoided places, remote countries, relocation, declared work authorization and unknown-sponsorship handling, section menu, draft persisted on the device, reduced motion, and a geography receipt | Explicit request ([ADR 0038](architecture/decisions/0038-geographic-targeting-stage-screen.md)). DEC-026 and DEC-029 stay Open | **Complete** 2026-12-09 |
| M2.12 | Onboarding stage 6, career objectives: new Targeting module with immutable `career_objectives_version` (migrations `0015`, `0016`): role targets with levels, other titles, and priorities, contract types, preferred industries and skills, optional pay (floor, target, period, unpublished-pay rule) without currency conversion, and deal-breaker keywords, organizations, and industries; a `currency` table (migration `0017`) filled from the official ISO 4217 list by `npm run currencies:sync` and read through a cached port; stable issue codes; the stage-6 gate; the `career-fit.1` contract; and the stage screen with profile suggestions, a live search brief, a device draft, and a receipt | Explicit request ([ADR 0039](architecture/decisions/0039-career-objectives-stage.md)). DEC-033 and DEC-045 stay Open | **Complete** 2026-12-11 |
| M2.13 | Onboarding stage 7, tool connections: new Connections module with append-only `tool_connection_decision` (migrations `0018`, `0019`); LinkedIn added to the Composio toolkit enum; a catalog with LinkedIn, Gmail, Outlook, and Google Calendar recommended and GitHub and Slack optional; read and act access chosen per tool before connecting; the Composio route refusing a start without a recorded authorization and recording a disconnect before provider cleanup; server-verified `connected` records; skip, defer, and "decide the rest later"; the stage-7 progress state; and the stage screen with a connection hub and a summary receipt. The agreement gate moves from connecting to using a connection | Explicit request ([ADR 0041](architecture/decisions/0041-tool-connections-stage.md), amends ADR 0040). DEC-033, DEC-060, DEC-061, and DEC-062 stay Open | **Complete** 2026-12-11 |
| M2.14 | Onboarding stage 8 boundaries and templates: new Delegation module with append-only initial-mode and action-class decisions, Gmail and Outlook `email.send` decisions only when connected with Act access and pinned to that exact connection record, fail-safe mode lowering, fixed disclosure hashes and daily limits; new Templates module with four versioned English/French communication templates, documented variables, resolved previews, and Copilot/Autopilot eligibility; migrations `0021` to `0023`; the stage-8 screen and progress state. The stage stays incomplete after boundaries are set because the generated policy and approval are not built | Explicit request ([ADR 0042](architecture/decisions/0042-autonomy-boundaries-and-templates.md)). DEC-031, DEC-033, DEC-060, and DEC-080 stay unresolved | **Complete** 2026-12-11 |
| M2.15 | Onboarding stage 8 completion, delegation policy: deterministic sixteen-section policy generated by the Delegation module from a `PolicyContext` built by Onboarding (no persona input, no AI), immutable `delegation_policy_version` and `delegation_policy_approval` (migrations `0024`, `0025`), input and content fingerprints, idempotent generation, outdated detection and stage invalidation, A4 PDF export of at least ten pages on the PDF engine moved to `src/lib/pdf/`, hash-bound approval with four acknowledged key sections, and the policy reader, approval, and receipt in the stage-8 screen. The policy is written in English or French from the app locale | Explicit request ([ADR 0043](architecture/decisions/0043-delegation-policy-generation-and-approval.md)). DEC-031 stays Proposed; DEC-033, DEC-060, and DEC-080 unchanged | **Complete** 2026-12-14 |
| M2.16 | Onboarding stage 9, AI Delegation Agreement: stage state from Consent (accepted, not accepted, re-consent, unavailable), an acceptance action gated on session and unlocked stage that forwards the user's per-section acknowledgements, a signed-in Markdown export of the offered or an accepted version at `/api/consent/agreements/[version]`, and the stage screen with reader, contents rail, read progress, per-section confirmations, final acceptance, and receipt. No table, migration, or dependency | Explicit request ([ADR 0044](architecture/decisions/0044-agreement-stage.md)). DEC-020 stays Open, so the agreement cannot be accepted in production | **Complete** 2026-12-14 |
| M2.17 | Onboarding stage 10, readiness and activation: Identity's append-only `agent` and `agent_state_transition` (migrations `0026`, `0027`) with lazy provisioning and the `provisioned → ready` transition only; `evaluateReadiness` in Onboarding over twelve owner gates with reason codes, resolving stages, required proof references, and a SHA-256 evidence fingerprint; declined AI consent denied as a fail-safe while DEC-023 is Proposed; an input-free `activateAgent` action; the stage screen with the readiness checklist, activation panel, a skippable post-commit activation sequence, and an activation receipt. No tenant membership, pause, resume, suspension, or mission | Explicit request ([ADR 0045](architecture/decisions/0045-readiness-and-agent-activation.md)). DEC-020 stays Open, so activation cannot occur in production; DEC-023 stays Proposed | **Complete** 2026-12-14 |
| M2.18 | Interim workspace overview: new presentation-only Workspace module composing owner queries; profile, search focus, and agent cards in the left column; an Opportunities card stating discovery is unavailable and a feed of committed onboarding records in the middle column. Interim: `ready` shows as Active, and the feed is replaced by recommendations, activity history, and presence when they exist | Explicit request ([ADR 0046](architecture/decisions/0046-interim-workspace-overview.md)) | **Complete** 2026-12-14 |
| M2.19 | Workspace settings: `/settings` with a LinkedIn-style header (cover image, profile photo, editable first and last name, headline) above every onboarding choice, each reopening its stage editor; photo and cover uploaded through Identity's public UploadThing routes (`user.cover_image`, migration `0028`); overview profile, search focus, and agent cards and the account menu link to settings | Explicit request ([ADR 0047](architecture/decisions/0047-workspace-settings-and-account-media.md)) | **Complete** 2026-12-14 |
| M2 remainder | Uploaded-CV path to stage 4; CV storage of uploads; tenant-scoped readiness once the M1 remainder exists | DEC-020 to DEC-035 Accepted; M1 remainder; explicit request | Not started |

M2.17 verification (2026-12-14): `npm run lint`, `npm run typecheck`, `npm run test` (1010 tests), and `npm run build` pass. Migrations `0026` and `0027` were generated, pass `drizzle-kit check`, and were not applied. The screen was not exercised in a signed-in browser against a migrated database. FR-027 and ARC-223 are met in the application for development; activation stays unavailable in production while DEC-020 is Open.

M2.16 verification (2026-12-14): `npm run lint`, `npm run typecheck`, `npm run test` (962 tests), and `npm run build` pass. The screen was not exercised in a signed-in browser against a migrated database. AC-006 is met in the application for the draft in development; stage 10 stays unavailable because `ReadinessService` does not exist.

M2.15 verification (2026-12-14): `npm run lint`, `npm run typecheck`, `npm run test` (931 tests), and `npm run build` pass. Migrations `0024` and `0025` were generated and not applied. A rendered policy with minimal inputs is 17 pages and about 5,000 words. The screen was not exercised against a migrated signed-in database. AC-005 is met in the application; stage 9 stays unavailable because the agreement is unreviewed.

M2.14 verification (2026-12-11): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. Migrations `0021` to `0023` were generated and not applied. The focused Delegation, Templates, onboarding-progress, and localization suite passes 77 tests. No provider account was contacted, no external action exists, and the screen was not exercised against a migrated signed-in database. Stage 8 remains `in_progress` after the boundaries are set; AC-032 is met for template customization, preview, versioning, and mode restriction, while AC-005 remains unmet.

M2.13 verification (2026-12-11): `npm run lint`, `npm run typecheck`, `npm run test` (850 tests), and `npm run build` pass. Migrations `0018_tool_connections` and `0019_tool_connections_immutability` were generated and not applied. Composio's LinkedIn toolkit was checked in its documentation; no Composio account was contacted, and the screen was not viewed in a signed-in browser.

M2.12 verification (2026-12-11): `npm run lint`, `npm run typecheck`, `npm run test` (801 tests), and `npm run build` pass. Migrations `0015_career_objectives`, `0016_career_objectives_immutability`, and `0017_currency` were generated and not applied, and the currency table was not synced; `npm run currencies:sync -- --dry-run` parsed 155 currencies from the ISO 4217 list published 2026-09-17. The screen was not viewed in a signed-in browser. AC-004 holds for the role-target part in the server and interface.

M2.11 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. `maplibre-gl` added; its worker is emitted as a static asset. The globe was viewed in a signed-in development browser. No tile server, geocoder, or paid map provider is contacted at run time. AC-004 and AC-074 hold in the interface for the list path and the globe; accessibility and coverage targets stay Open (DEC-029).

M2.10 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test` (725 tests), and `npm run build` pass. Migrations `0013_geographic_target` and `0014_geographic_target_immutability` were generated and not applied. No external geocoder, tile server, or network call is used at run time. AC-004 and AC-074 hold in their server-side part: one saved target from search or map points; the screen and globe are not built. ARC-122 holds for radius areas (polygons are not supported). INT-053 holds: place search runs on bundled data only.

M2.9 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. Migrations `0011` and `0012` are still not applied to the development database, and no UploadThing, DeepSeek, or Trigger.dev account was contacted, so the screen was not exercised end to end in a signed-in browser. AC-073 and AXP-013 hold in the stage screen; AC-002 and AC-003 stay partial because the uploaded CV file is not preserved.

M2.8 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test` (605 tests), and `npm run build` pass. A render of the reference content matches the reference PDF's page-1 line breaks within 0.4 pt; differences come from content Scout does not hold (contact details, skill groups, interests, education locations).

M2.7 verification (2026-12-09): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. Migrations `0011_resume` and `0012_resume_immutability` were generated and not applied. Rendered PDFs were read back with `pdfjs-dist` in tests and inspected visually. No DeepSeek, UploadThing, or Trigger.dev account was contacted, so AI wording, private upload, and the `Trigger` CI job are unverified against the providers. AC-073 and AXP-013 hold in the server-side part; AC-002 and AC-003 wait for the stage screen.

M2.1 verification (2026-12-07): `npm run lint`, `npm run typecheck`, `npm run test` (175 tests), and `npm run build` pass. Migrations `0001_legal_consent` and `0002_legal_consent_immutability` were applied to the development database; both tables and all four append-only triggers are present. AC-006 and AC-007 are met for the agreement only in their server-side part: no reviewed version exists, and review screens are not built. SEC-010, SEC-011, and ARC-182 stay open until the operational workspace, readiness, and onboarding call the gates.

M2.6 verification (2026-12-08): `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. Migration `0010_profile_cv_import` was applied to the development database. A synthetic two-column CV was imported end to end against DeepSeek. FR-003 is met in part: facts are extracted and reviewed, but the source file is not preserved. The interface was not exercised in a signed-in browser session.

M2.5 verification (2026-12-08): `npm run lint`, `npm run typecheck`, `npm run test` (363 tests), and `npm run build` pass. Migrations `0008_professional_profile` and `0009_professional_profile_immutability` were applied to the development database; the table and its update trigger are present. AC-072 and AXP-011 hold for the only inference path (profile extraction) and must be rechecked for each new one. The AI path was not exercised against DeepSeek, because no model is configured.

M2.4 verification (2026-12-08): `npm run lint`, `npm run typecheck`, `npm run test` (300 tests), and `npm run build` pass. Migrations `0006_agent_persona` and `0007_agent_persona_immutability` were applied to the development database; the table and its update trigger are present. AC-070 is met for onboarding except the contrast target; AXP-002 is met; AXP-005 is not met (presets are not evaluated); ARC-221 is checked only as a dependency rule until decision services exist.

M2.3 verification (2026-12-08): `npm run lint`, `npm run typecheck`, `npm run test` (236 tests), and `npm run build` pass. Migrations `0004_ai_processing_consent` and `0005_ai_processing_consent_immutability` were applied to the development database. AC-072 and AXP-011 stay open until an inference path reads the decision; AXP-012 is not met by the draft.

M2.2 verification (2026-12-08): `npm run lint`, `npm run typecheck`, `npm run test` (197 tests), and `npm run build` pass. Migration `0003_privacy_notice_kind` was applied to the development database. Without a session, `/` and `/onboarding` redirect to `/sign-in`. Stage 0 checks only the notice acknowledgement; its tenant and agent conditions wait for the M1 remainder.

### M3: Discovery and matching

| Entry | DEC-040, DEC-041, DEC-043 to DEC-050 Accepted |
|---|---|

| Exit gate | Measure |
|---|---|
| Native ingestion | AC-010 to AC-014 pass for at least one verified native source |
| Discovery architecture | ARC-100 to ARC-126 pass |
| Quota and ledgers | ECO-001 to ECO-006, ECO-020 to ECO-028, ARC-200 to ARC-206 pass |
| Recommendations | AC-077, AXP-027, AXP-028, ARC-227 pass |
| Safety measures | Private-to-public flow, budget overrun, and unaccounted provider calls: 0 in load and fault tests |

### M3 progress

| Slice | Scope | Entry | State |
|---|---|---|---|
| M3.1 | Discovery and matching foundation: GDE `discovery` (source registry with review, health, and circuit; Greenhouse, Lever, and Ashby adapters; bundled catalog of 27 boards checked live; origin-bound HTTP client) and `opportunity-index` (versioned normalization with field provenance, persistent canonicalization with link rules, closure, freshness, PostgreSQL full-text search); PAR `matching` (search runs with plans, checkpoints, resume, cancel, reuse by input fingerprint; `relevance.1` scoring over `career-fit.1` and `geography-fit.1`; grounded, consent-checked, operator-limited DeepSeek enrichment; append-only feedback and reversible learned signals; feed-card projection with provenance; authenticated server actions; ten agent operations as AI SDK tools) and `budget` (weekly autonomous-time ledger); Trigger.dev tasks `discovery.sync-source`, `discovery.refresh-sources`, `discovery.reap-sync-runs`, `matching.run-search`, `matching.scheduled-searches`; migrations `0029`, `0030`; transactional Neon WebSocket client. No frontend, no authentication change | Explicit request ([ADR 0048](architecture/decisions/0048-discovery-and-matching-foundation.md)). DEC-040 to DEC-050 unchanged, so production retrieval, scheduled searches, and AI enrichment stay off by default | **Complete** 2026-12-15 |
| M3.2 | Opportunities interface: LinkedIn-style feed with infinite scroll, URL filters in a dialog, optimistic feedback with undo, viewport-based seen state; detail page with score components, signals, AI section, fit, sources, and feedback history; search composer with preview, live status, cancel, resume, and history page; learned preferences with retraction; discovery statistics and weekly time; overview preview replacing the interim card; `previewOpportunitySearch` action; catalog registration before a search refresh | Explicit request ([ADR 0049](architecture/decisions/0049-opportunities-interface.md)). DEC-040 to DEC-050 unchanged | **Complete** 2026-12-15 |
| M3 remainder | Approved production sources, Cost Guard money ledger, observation history, aggregator and regional sources, user-supplied URLs, email discoveries, recommendations and notifications | DEC-040 to DEC-050 Accepted; explicit request | Not started |

M3.2 verification (2026-12-15; layout amended the same day, see [ADR 0049](architecture/decisions/0049-opportunities-interface.md#amendment-2026-12-15-two-column-layout-and-live-search-steps)): `npm run lint`, `npm run typecheck`, `npm run test` (1,219 passed; 9 skipped), and `npm run build` pass. The first build attempt failed only because Google Fonts was unreachable, and a retry passed. The build then found `usePathname` outside Suspense on the dynamic detail route, so each workspace navigation link now resolves its active state inside a Suspense boundary. In a signed-in development browser, the user saw the three-column feed, the composer, the statistics, and a manual search that completed with 0 candidates because the source registry was empty. That led to registering the catalog before a search refresh. No opportunity card, detail page, feedback action, infinite-scroll page, or undo has been seen in a browser with real listings yet. AC-013 now holds in the interface

M3.1 verification (2026-12-15): `npm run lint`, `npm run typecheck`, `npm run test` (1,179 passed; 9 skipped: 6 database-gated and 3 live-network), and `npm run build` pass. With `SCOUT_LIVE_SOURCES=1`, the live test fetched and normalized 417 real listings from the Vercel (Greenhouse), Palantir (Lever), and Linear (Ashby) boards with no rejections. `src/db/__tests__/discovery-persistence.test.ts` (concurrent canonicalization, duplicate prevention, full-text retrieval, closure, database tenant isolation, append-only feedback, concurrent budget reservations) needs `SCOUT_TEST_DATABASE_URL` and was not run: provisioning a temporary database was declined in this session. Migrations `0029` and `0030` pass `drizzle-kit check` and were not applied. No Trigger.dev worker, DeepSeek call, or provider account was used. AC-010, AC-011, and AC-012 hold in development; AC-013 holds in the backend contract; AC-014 holds because no fallback exists; AC-053 holds.

### M4: Copilot, connections, conversation, notifications

| Entry | DEC-060 to DEC-070 Accepted |
|---|---|

| Exit gate | Measure |
|---|---|
| Connected action | AC-030 to AC-033 pass; one verified connected-tool action completes exactly once |
| Copilot | AC-024, SEC-012, SEC-030 to SEC-035, INT-040 to INT-042 pass; duplicate sends: 0 |
| Integrations | INT-001 to INT-026 and INT-030 to INT-036 pass |
| Conversation and notifications | AC-076, AC-078, AXP-020 to AXP-026, AXP-030 to AXP-037, ARC-225, ARC-226, ARC-228 pass |
| Templates and learning | AC-020 to AC-022, AC-032, AC-079 pass |

### M5: Autopilot

| Entry | DEC-080 to DEC-084 Accepted |
|---|---|

| Exit gate | Measure |
|---|---|
| Authority | AC-023, AC-025, AC-051, ARC-160 to ARC-169, SEC-013, SEC-016 pass |
| Durable execution | AC-040 to AC-042, ARC-140 to ARC-155 pass |
| Budget | AC-043 to AC-045, ECO-010 to ECO-015, ECO-030 to ECO-038 pass; charged time ≤ 18,000 seconds per tenant per period under concurrent load; overrun count 0 |

### M6: Learning, recovery, hardening, release

| Entry | DEC-090 to DEC-096 Accepted |
|---|---|

| Exit gate | Measure |
|---|---|
| Lifecycle | SEC-040 to SEC-046, ARC-052, ARC-053, ARC-188, ARC-189 pass; export and deletion complete across every owning module |
| Intelligence | ARC-070 to ARC-095 pass; stale-reuse, deletion-influence, and duplicate-active-outcome violations: 0 |
| Resilience | AC-053, ARC-043, ARC-044 pass; incident exercise completed per DEC-091 |
| MVP release gate | Every product acceptance criterion passes ([MVP scope](product/mvp-scope.md#mvp-release-gate)); success measures from DEC-096 instrumented |

## Change control

A milestone's scope or gates change only through an explicit request, recorded here with the date. Moving a decision between milestones updates its **Blocks** column in the decision register.

| Date | Change |
|---|---|
| 2026-12-15 | M3.2 natural-language search bar requested and completed ([ADR 0049 amendment](architecture/decisions/0049-opportunities-interface.md#amendment-2026-12-15-natural-language-search-bar)): AI Elements composer, DeepSeek tool loop over the collection, web search only through Scout's discovery run after user approval. `@ai-sdk/react` added; no migration; DEC-042 unchanged. The AI SDK boundary now allows type-only imports ([ADR 0029 amendment](architecture/decisions/0029-assistant-ai-center.md#amendment-2026-12-15-bounded-agent-chat-and-type-only-imports)) |
| 2026-12-15 | M3 split: M3.1 discovery and matching foundation requested and completed ahead of the M3 entry decisions ([ADR 0048](architecture/decisions/0048-discovery-and-matching-foundation.md)). No dependency added; the Neon WebSocket driver already installed is now used for transactions. Production sources stay disabled until DEC-040 |
| 2026-12-14 | M2.19 workspace settings requested and completed ([ADR 0047](architecture/decisions/0047-workspace-settings-and-account-media.md)). First UploadThing client routes, public by choice for display images. Migration `0028` added; no dependency added |
| 2026-12-14 | M2.18 interim workspace overview requested and completed ([ADR 0046](architecture/decisions/0046-interim-workspace-overview.md)). The user chose to keep it as is until the owning views exist. No dependency or migration added |
| 2026-12-14 | M2.17 readiness and agent activation requested and completed ([ADR 0045](architecture/decisions/0045-readiness-and-agent-activation.md)), ending the onboarding journey. The user chose a minimal Identity agent record ahead of the M1 remainder and a fail-safe denial of declined AI consent. No dependency added; DEC-020 stays Open and DEC-023 Proposed |
| 2026-12-14 | M2.16 agreement stage requested and completed ([ADR 0044](architecture/decisions/0044-agreement-stage.md)). The policy reader's scroll tracking became the shared `useDocumentReader` hook. No dependency or migration added; DEC-020 stays Open |
| 2026-12-14 | M2.15 delegation policy generation, export, and approval requested and completed ([ADR 0043](architecture/decisions/0043-delegation-policy-generation-and-approval.md)), completing stage 8. The PDF engine moved to `src/lib/pdf/` as shared code. No dependency added; DEC-031 stays Proposed |
| 2026-12-11 | M2.14 autonomy boundaries and communication templates requested and completed ([ADR 0042](architecture/decisions/0042-autonomy-boundaries-and-templates.md)). The generated delegation policy and approval remain outside the slice, so stage 8 stays in progress. No dependency added; DEC-060 and DEC-080 unchanged |
| 2026-12-11 | M2.13 refined on request: live Composio catalog search with any confirmed toolkit connectable (migration `0020`), a three-column tool grid with the shared entry dialog, search and filters, a horizontal agent hub, `rounded-md` at most, and no shadows ([ADR 0041](architecture/decisions/0041-tool-connections-stage.md)) |
| 2026-12-11 | M2.13 tool connections stage requested and completed ([ADR 0041](architecture/decisions/0041-tool-connections-stage.md)). LinkedIn added to the Composio toolkits on request; connecting no longer checks the agreement gate, which now applies to using a connection. No dependency added |
| 2026-12-11 | M2.12 career objectives stage requested and completed ([ADR 0039](architecture/decisions/0039-career-objectives-stage.md)). Currencies come from the official ISO 4217 list stored in the database, never hard-coded or converted. No dependency added |
| 2026-12-09 | M2.11 geographic targeting stage screen requested and completed ([ADR 0038](architecture/decisions/0038-geographic-targeting-stage-screen.md)). `maplibre-gl` added; Natural Earth country shapes bundled as display-only data; DEC-026 unchanged |
| 2026-12-09 | M2.10 geographic targeting stage backend requested and completed ([ADR 0037](architecture/decisions/0037-geographic-targeting-stage-backend.md)). GeoNames country and region reference data bundled under CC BY 4.0 with a build script; no dependency added; DEC-026 and DEC-049 unchanged |
| 2026-12-09 | M2.9 validated resume stage screen requested and completed ([ADR 0035](architecture/decisions/0035-validated-resume-stage-screen.md)). Edits may start from any current-profile version (amends ADR 0033). CI `Deploy` decoupled from `Trigger` on request. No dependency added; DEC-024 and DEC-025 unchanged |
| 2026-12-09 | M2.7 validated resume stage backend requested and completed ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md)). `FileStorage` gains private server uploads, `src/lib/trigger/` gains a run access port, and CI gains the `Trigger` job on request. No dependency added; DEC-024 and DEC-034 unchanged |
| 2026-12-09 | M1.12 UploadThing setup requested and completed ([ADR 0032](architecture/decisions/0032-uploadthing-setup-and-file-storage-port.md)). UploadThing locations accepted; DEC-024 and DEC-025 unchanged |
| 2026-12-09 | M1.11 Trigger.dev setup requested and completed ([ADR 0031](architecture/decisions/0031-trigger-dev-setup-and-dispatch-port.md)). Task entrypoint location accepted; DEC-016 unchanged |
| 2026-12-08 | M2.6 CV import and optional profile sections requested and completed ([ADR 0030](architecture/decisions/0030-cv-import-and-optional-profile-sections.md)). `@edwinfom/resume-intel` evaluated and not adopted; `pdfjs-dist` added. The source CV is discarded by request, so FR-003 file preservation waits for DEC-024 and DEC-025 |
| 2026-12-08 | M2.5 skill suggestions refined on explicit request, adapted from job-pilot: profile-grounded suggestions with kind, basis, and reason; a "Suggested from your profile" panel; a keyboard combobox; a per-user result cache and separate search budget. Stored skill facts unchanged (name and origin); proficiency levels not added |
| 2026-12-07 | M1 split: M1.1 project initialization requested and completed with DEC-010, DEC-013, DEC-014 (Zod), and ADR 0014 accepted. The remaining M1 entry decisions still gate the rest of M1 |
| 2026-12-07 | M1.2 tests and CI requested and completed with DEC-011 and DEC-012 accepted |
| 2026-12-07 | M1.3 Better Auth server requested and completed; DEC-017 accepted for sign-in methods only |
| 2026-12-07 | M1.4 email OTP sign-in requested and completed; DEC-017 sign-in methods amended to add email OTP |
| 2026-12-07 | M1.5 password sign-in and recovery requested and completed; DEC-017 amended for passwords and password recovery |
| 2026-12-07 | M1.6 email templates and preview requested and completed ([ADR 0019](architecture/decisions/0019-email-templates-and-preview.md)) |
| 2026-12-07 | Avatar rendering library added on explicit request: DiceBear and the custom `plush` style ([ADR 0015](architecture/decisions/0015-avatar-rendering-library.md)). Outside M1 scope; DEC-028 catalog decisions remain Proposed |
| 2026-12-07 | M1.7 authentication UI requested and completed; DEC-014 accepted for React Hook Form ([ADR 0020](architecture/decisions/0020-authentication-ui-and-forms.md)) |
| 2026-12-07 | M1.9 Resend delivery of authentication codes requested and completed ([ADR 0022](architecture/decisions/0022-resend-delivery-for-authentication-codes.md)) |
| 2026-12-07 | M1.10 container image and Dokploy delivery requested and completed; DEC-015 accepted for the hosting platform only, DEC-012 amended ([ADR 0024](architecture/decisions/0024-container-image-and-dokploy-delivery.md)) |
| 2026-12-08 | M2.5 onboarding stage 3 (professional profile) requested and completed with AI assistance and zustand draft persistence ([ADR 0028](architecture/decisions/0028-professional-profile-stage.md)). `ai` and `@ai-sdk/deepseek` added under ADR 0001; `all-the-cities` added for profile location suggestions. DEC-021, DEC-022, DEC-034, and DEC-035 unchanged |
| 2026-12-08 | M2.4 onboarding stage 2 (agent persona) requested and completed ([ADR 0027](architecture/decisions/0027-agent-persona-stage.md)). DEC-027 amended to accept English and French as conversation languages; DEC-028 and DEC-029 unchanged; provisional catalog values recorded in the ADR |
| 2026-12-08 | M2.3 onboarding stage 1 (AI processing consent) requested and completed ([ADR 0026](architecture/decisions/0026-ai-processing-consent-stage.md)). DEC-021, DEC-022, and DEC-023 unchanged |
| 2026-12-08 | M2.2 onboarding shell and stage 0 (base privacy notice) requested and completed ahead of the M1 remainder ([ADR 0025](architecture/decisions/0025-onboarding-shell-and-base-notice-stage.md)). DEC-036 added and Open |
| 2026-12-07 | M2 split: M2.1 consent management for legal agreements requested and completed ahead of the M1 remainder and the M2 entry decisions ([ADR 0023](architecture/decisions/0023-legal-agreement-consent-and-gates.md)). DEC-020 and DEC-033 remain Open |
