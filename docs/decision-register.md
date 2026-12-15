# Decision register

Status: **Established** as the single tracker of unresolved decisions, compiled in the M0 audit on 2026-12-07. Each entry is **Open** (no candidate), **Proposed** (a documented candidate awaiting acceptance), or **Accepted** (with date and link). Nothing here is decided by being listed.

## How to use it

- **Blocks** names the earliest [roadmap](roadmap.md) milestone that cannot start (M0 exit, M1) or cannot complete (M2–M6, Release) without the decision.
- To resolve an entry: record the outcome in its source document (or an ADR when it changes boundaries, dependencies, security, or operations), then mark the entry **Accepted** here with the date and link. Do not delete entries.
- A capability that depends on an unresolved entry stays disabled or fails closed.
- Owners are roles: Product, Legal, Security, Operations, Engineering.

## M0 exit

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-001 | Does M0.9 exist? If so, its scope; if not, record that it was skipped | Open | [Readiness review](m0-readiness-review.md) C1 | Product | M0 exit |
| DEC-002 | Confirm that the M0.10 onboarding order supersedes the M0.1 order | Proposed (applied in docs) | C4, [user journeys](product/user-journeys.md) | Product | M0 exit |
| DEC-003 | Make FR-006 vendor-neutral ("through the accepted connected-tool broker or direct adapters") or keep Composio in the requirement | Open | C9, FR-006, ADR 0011 | Product | M0 exit |

## M1 entry (foundation)

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-010 | Package manager, Node.js, Next.js, TypeScript, and library versions | **Accepted** 2026-12-07: npm, Node.js 24 or later, Next.js 16.4.6, React 19.3.0, TypeScript 5, Tailwind CSS 4.3.3, ESLint 9, matching Velo; see [Development](development/README.md#toolchain) | [Development](development/README.md) | Engineering | M1 |
| DEC-011 | Test levels, tooling, and minimum quality gates | **Accepted** 2026-12-07: risk-based order with Vitest; integration-database and end-to-end tooling remain **Open** until their first test ([conventions](architecture/conventions.md#testing-and-quality-gates)) | [Conventions](architecture/conventions.md) M0.2 item 5 | Engineering | M1 |
| DEC-012 | CI pipeline and required checks | **Accepted** 2026-12-07: GitHub Actions `CI` workflow, `Verify` job (lint, type check, test, build) on pushes and pull requests to `main` ([conventions](architecture/conventions.md#testing-and-quality-gates)); amended 2026-12-07 with `Image`, `Migrate`, and `Deploy` jobs ([ADR 0024](architecture/decisions/0024-container-image-and-dokploy-delivery.md)) | Conventions | Engineering | M1 |
| DEC-013 | Physical module layout | **Accepted** 2026-12-07: Velo shape ([conventions](architecture/conventions.md#physical-layout)); domain, port, adapter, and task locations are defined when the first module needs them | Conventions verification basis | Engineering | M1 |
| DEC-014 | Validation and form libraries (Velo uses Zod, `drizzle-zod`, React Hook Form) | **Accepted** 2026-12-07 for Zod 4 (environment and boundary validation); React Hook Form **Accepted** 2026-12-07 ([ADR 0020](architecture/decisions/0020-authentication-ui-and-forms.md)); `drizzle-zod` remains **Open** until a milestone needs it | Conventions | Engineering | M1 |
| DEC-015 | Hosting platform, environments, regions, backup policy, recovery objectives | **Accepted** 2026-12-07 for the hosting platform and production delivery: Docker image on GHCR deployed to Dokploy by webhook ([ADR 0024](architecture/decisions/0024-container-image-and-dokploy-delivery.md)); environments beyond production, regions, backups, and recovery objectives remain **Open** | [Providers and deployment](architecture/providers-and-deployment.md) | Operations | M1 |
| DEC-016 | Neon plan and region; Trigger.dev plan | Open. A Trigger.dev Cloud project `scout` exists for development ([ADR 0031](architecture/decisions/0031-trigger-dev-setup-and-dispatch-port.md)), and CI deploys its tasks to `prod` ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md)); neither resolves the entry | Provider capability matrix | Operations | M1 |
| DEC-017 | Sign-in methods and identity recovery methods for Better Auth | **Accepted** 2026-12-07 for sign-in: Google and GitHub OAuth ([ADR 0016](architecture/decisions/0016-better-auth-server-and-social-sign-in.md)) email OTP ([ADR 0017](architecture/decisions/0017-email-otp-sign-in.md)), and email and password without sign-up ([ADR 0018](architecture/decisions/0018-password-sign-in-and-recovery.md)); password recovery by emailed code Accepted (ADR 0018); other identity recovery methods remain **Open** | M0.6 open list | Product, Security | M1 |
| DEC-018 | Database row-level security as additional control | Proposed | [Data and tenancy](architecture/data-and-tenancy.md) | Engineering, Security | M1 |
| DEC-019 | Exact names and payloads for event-catalog entries marked Proposed; `budget` and `opportunities` topic names | Proposed | [Event catalog](architecture/messaging-and-execution.md#event-catalog) | Engineering | M1 |

## M2: onboarding, profile, CV, geography

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-020 | Professional review and approval of the AI Delegation Agreement (B1) | Open. Version `0.1.0-draft` is registered as a draft ([ADR 0023](architecture/decisions/0023-legal-agreement-consent-and-gates.md)); acceptance of it is refused in production until a reviewed version is published | FR-021, M0.6 | Legal, Product | M2 |
| DEC-021 | DeepSeek tenant-private data-processing and cross-border acceptance (B2) | Open | ADR 0011 | Legal, Security | M2 |
| DEC-022 | AI processing notice text and launch jurisdictions | Open (jurisdictions found in audit; not named anywhere). Version `0.1.0-draft` is registered ([ADR 0026](architecture/decisions/0026-ai-processing-consent-stage.md)); decisions on it are refused in production until a reviewed version is published | M0.10 onboarding §3 | Legal | M2 |
| DEC-023 | Whether declining AI processing consent can still reach activation | Proposed (no). Readiness denies a declined consent as a fail-safe default until this is decided ([ADR 0045](architecture/decisions/0045-readiness-and-agent-activation.md)) | BR-070 | Product, Legal | M2 |
| DEC-024 | UploadThing paid plan, region, signed URL lifetime, callback verification (B3) | Open. The CV import reads the PDF in memory and never stores it ([ADR 0030](architecture/decisions/0030-cv-import-and-optional-profile-sections.md)). UploadThing is set up with private-only routes and no default signed URL lifetime ([ADR 0032](architecture/decisions/0032-uploadthing-setup-and-file-storage-port.md)). Rendered resume PDFs are uploaded as private files and downloaded only through signed URLs whose lifetime the operator sets in `RESUME_DOWNLOAD_URL_SECONDS` ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md)); none of these resolves the entry | ADR 0011 | Product, Operations | M2 |
| DEC-025 | Malware scanning mechanism and parser isolation for uploads | Open. The CV import parses PDFs in the web process with size, page, and text limits and no sandbox ([ADR 0030](architecture/decisions/0030-cv-import-and-optional-profile-sections.md)); this does not resolve the entry | M0.6 threat model | Security | M2 |
| DEC-026 | Tile source, geocoder, and country/region boundary data (B4) | Open (self-hosted OSM-derived tiles Proposed). Profile locations use a bundled GeoNames city list for text suggestions only ([ADR 0028](architecture/decisions/0028-professional-profile-stage.md)). Stage 5 resolves countries, regions, and cities through a `PlaceDirectory` port whose only adapter reads bundled GeoNames data with no network call ([ADR 0037](architecture/decisions/0037-geographic-targeting-stage-backend.md)); no tile source, external geocoder, or boundary polygons are chosen, so this does not resolve the entry. The stage 5 globe draws bundled Natural Earth country shapes as provisional display-only data, without a tile server ([ADR 0038](architecture/decisions/0038-geographic-targeting-stage-screen.md)); this does not resolve the entry either | M0.4, M0.8 | Product, Engineering | M2 |
| DEC-027 | Launch language, supported conversation languages, localization at launch | Interface localization **Accepted** 2026-12-07: English (default) and French ([ADR 0021](architecture/decisions/0021-interface-localization-and-theme.md)); conversation languages **Accepted** 2026-12-08: English (default) and French ([ADR 0027](architecture/decisions/0027-agent-persona-stage.md)) | Requirements, M0.10 | Product | M2 |
| DEC-028 | Persona catalogs: avatars and style, personality presets, accent palette, name length | Proposed (non-photorealistic; `direct`, `warm`, `analytical`). Avatar catalog and default `scout` chosen by the user 2026-12-07 ([ADR 0015](architecture/decisions/0015-avatar-rendering-library.md)); presets, palette, and name length remain. Provisional versioned values (`warm` default, six-color palette with `cobalt` default, 24 graphemes) are in use for onboarding stage 2 ([ADR 0027](architecture/decisions/0027-agent-persona-stage.md)); they do not resolve this entry | M0.10 persona | Product | M2 |
| DEC-029 | Accessibility, browser-support, and geographic coverage targets, including contrast target | Open | Requirements, M0.10 | Product | M2 |
| DEC-030 | Activation sequence content and the first mission after activation | Proposed | M0.10 onboarding §9 | Product | M2 |
| DEC-031 | Policy and agreement rendering rules (PDF, 11-point, 4,000 words) | Proposed. The stage-8 policy renders as an A4 PDF with 11-point body text and enforces only the confirmed ten-page minimum; generated policies exceed 4,000 words, but the rule itself is not accepted ([ADR 0043](architecture/decisions/0043-delegation-policy-generation-and-approval.md)) | [Delegation policy](product/ai-delegation-policy.md) | Product, Legal | M2 |
| DEC-032 | Special-category personal data: no inference, and the exact list | Proposed | M0.10 transparency §2 | Legal, Product | M2 |
| DEC-033 | Retention schedule for every data class (B9) | Open. Legal acceptance records are append-only and block user deletion (`ON DELETE RESTRICT`) until this is decided ([ADR 0023](architecture/decisions/0023-legal-agreement-consent-and-gates.md)). Resume versions, renders, approvals, delegation choices, action decisions, communication templates, and delegation policy versions and approvals are deleted with the user, but stored PDFs are not yet removed from UploadThing ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md), [ADR 0042](architecture/decisions/0042-autonomy-boundaries-and-templates.md)) | M0.6 lifecycle §2 | Legal, Security | M2 |
| DEC-034 | DeepSeek model identifiers, fallback models, explicit provider instance configuration | Open. The profile assist reads its model from `PROFILE_ASSIST_MODEL` with no default and is off when unset ([ADR 0028](architecture/decisions/0028-professional-profile-stage.md)); resume wording reuses it ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md)); this does not resolve the entry | ADR 0001, matrix | Engineering | M2 |
| DEC-035 | Numeric limits for interactive inference: per-call and envelope tokens, money, rates | Open. Match enrichment calls per search run come only from the operator-set `MATCH_ASSIST_MAX_CALLS_PER_RUN`, off when unset ([ADR 0048](architecture/decisions/0048-discovery-and-matching-foundation.md)). The profile assist requires operator-set output-token and hourly request limits with no defaults, enforced per process ([ADR 0028](architecture/decisions/0028-professional-profile-stage.md)). Resume wording uses a provisional limit of 10 AI generations per user per hour, counted from stored records, and an optional `RESUME_ASSIST_MAX_OUTPUT_TOKENS` ([ADR 0033](architecture/decisions/0033-validated-resume-stage-backend.md)); this does not resolve the entry | M0.7 | Operations | M2 |
| DEC-036 | Professional review and publication of the base privacy notice: controller, contact point, processing locations, transfers, retention | Open. Version `0.1.0-draft` is registered as Consent kind `privacy_notice` ([ADR 0025](architecture/decisions/0025-onboarding-shell-and-base-notice-stage.md)); acknowledgement is refused in production until a reviewed version is published | Onboarding stage 0, M0.6 §3 | Legal, Product | M2 |

## M3: discovery and matching

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-040 | Initial native job sources and per-source compliance approvals (B6) | Open. M3.1 registers 27 public Greenhouse, Lever, and Ashby boards as `review: pending`; they run only in development behind `DISCOVERY_UNREVIEWED_SOURCES`, which production refuses ([ADR 0048](architecture/decisions/0048-discovery-and-matching-foundation.md)). This does not resolve the entry | M0.4 | Product, Legal | M3 |
| DEC-041 | Accept, revise, or reject ADR 0013 retrieval library bindings | Proposed. M3.1 uses only documented JSON APIs, so no crawl library is installed | [ADR 0013](architecture/decisions/0013-discovery-retrieval-stage-bindings.md) | Engineering | M3 |
| DEC-042 | External search fallback providers | Open. None integrated in M3.1; HarvestAPI and Firecrawl evaluated only on paper ([capability mapping](architecture/discovery/jobpilot-capability-mapping.md)) | M0.4 | Product | M3 (not required for MVP, AC-053) |
| DEC-043 | Weekly reset rule (BR-056) and timezone-change mechanic | Proposed. The M3.1 budget uses Monday 00:00 UTC provisionally because no user time zone is stored ([ADR 0048](architecture/decisions/0048-discovery-and-matching-foundation.md)); this does not resolve the entry | M0.7 | Product | M3 (any autonomous mission) |
| DEC-044 | Charge policy for waiting time (BR-057) | Proposed | M0.7 | Product | M3 |
| DEC-045 | Numeric limits for discovery, missions, concurrency, retries, freshness, matching rules, provider budgets, global cap | Open. M3.1 uses provisional constants in `src/modules/discovery/constants/sources.ts`, `src/modules/opportunity-index/constants/opportunity.ts`, and `src/modules/matching/constants/matching.ts` ([implemented contract](architecture/discovery/implemented-contract.md)); this does not resolve the entry | M0.4, M0.5, M0.7, M0.8 | Operations, Product | M3 |
| DEC-046 | Degradation level boundaries | Proposed | M0.7 | Operations | M3 |
| DEC-047 | Entitlement values: active missions, intervals, concurrency, storage, templates, connected tools, exports | Open | M0.7 entitlements | Product | M3 |
| DEC-048 | Embedding model, dimensions, distance metric, index parameters | Open. M3.1 matches with PostgreSQL full-text search and structured rules only | M0.3 | Engineering | M3 |
| DEC-049 | Spatial extension (none until accepted) | Open. Geographic fit uses haversine distance and bounding-box prefilters in application code ([ADR 0037](architecture/decisions/0037-geographic-targeting-stage-backend.md)); M3.1 prefilters opportunities by country-code arrays ([ADR 0048](architecture/decisions/0048-discovery-and-matching-foundation.md)) | M0.4 | Engineering | M3 |
| DEC-050 | Two-person approval for raising budgets and caps | Open | M0.7 | Operations | M3 |

## M4: Copilot, connections, conversation, notifications

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-060 | First connector and action (send-only email) and scopes | Proposed. Stage 8 has a provisional `email.send` decision catalog for Gmail and Outlook, but no connected-tool action or runtime consumes it ([ADR 0042](architecture/decisions/0042-autonomy-boundaries-and-templates.md)) | ADR 0011 | Product | M4 |
| DEC-061 | OAuth client ownership, restricted-scope assessment, Microsoft publisher verification | Open | ADR 0011 | Product, Security | M4 |
| DEC-062 | Composio multi-tenant commercial and retention terms (B7) | Open | ADR 0011 | Legal | M4 |
| DEC-063 | Deterministic `Message-ID` for sends | Proposed | M0.8 | Engineering | M4 |
| DEC-064 | Grant TTLs | Open | M0.6 | Security | M4 |
| DEC-065 | Closed intent registry contents | Open | M0.10 | Product | M4 |
| DEC-066 | Out-of-app notification channels and providers; frequency caps, quiet hours, digests (B10) | Open | M0.10 | Product | M4 |
| DEC-067 | Out-of-app notification content rules | Proposed | M0.10 | Product, Security | M4 |
| DEC-068 | Intervention expiry, reminders, mission-level pause behavior by kind | Open | M0.5, M0.10 | Product | M4 |
| DEC-069 | Disclosure of AI assistance to recipients | Open | M0.10 | Legal | M4 |
| DEC-070 | Webhook debounce windows, subscription renewal margins, probe intervals | Open | M0.8 | Engineering | M4 |

## M5: Autopilot

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-080 | Always-confirm action classes (B8) | Open. Stage 8 records fixed stop rules for its provisional email-send class, not the exhaustive always-confirm catalog ([ADR 0042](architecture/decisions/0042-autonomy-boundaries-and-templates.md)) | M0.6 | Product | M5 |
| DEC-081 | Mission priority order and user-set priority | Proposed | M0.5 | Product | M5 |
| DEC-082 | Eligible event types, mission creation and edit UX, recurrence and timezone semantics | Open | M0.5 | Product | M5 |
| DEC-083 | Fault credits (BR-058) | Proposed | M0.7 | Product | M5 |
| DEC-084 | Suspended-execution expiry | Open | M0.7 | Product | M5 |

## M6 and release

| ID | Decision | Status | Source | Owner | Blocks |
|---|---|---|---|---|---|
| DEC-090 | Commercial-use and anti-abuse restrictions (BR-063, BR-064) | Proposed | M0.7 | Product, Legal | Release |
| DEC-091 | Incident severity, response objectives, on-call ownership, breach-notice process | Open | M0.6 | Security, Legal | Release |
| DEC-092 | Kill-switch propagation objectives | Open | M0.6 | Security | Release |
| DEC-093 | Support access model, break-glass roles, dual control | Open | M0.6 | Security | Release |
| DEC-094 | Audit log integrity mechanism | Open | M0.6 | Security | Release |
| DEC-095 | Legal holds and statutory retention exceptions | Open | M0.6 | Legal | Release |
| DEC-096 | Success measures and numeric efficiency targets | Proposed (measures); Open (targets) | Vision, M0.3, M0.4 | Product | Release |

## Deferred beyond the MVP

| ID | Decision | Status | Source | Owner |
|---|---|---|---|---|
| DEC-100 | LinkedIn partner eligibility and automation terms | Open | M0.8 | Legal |
| DEC-101 | Mailbox reading (restricted scopes) | Open | M0.8 | Product, Security |
| DEC-102 | Daytona isolation, network, secret, resource, cleanup policy | Open | M0.5 | Security |
| DEC-103 | Paid plans, pricing, currency, tax, refunds, payment provider; downgrade handling (BR-065, Proposed) | Open | M0.7 | Product, Legal |
| DEC-104 | Account transfer and merge | Open | Data and tenancy | Product |
| DEC-105 | User-uploaded or generated avatars | Open | M0.10 | Product |
| DEC-106 | Service extraction, database per service, broker, regional placement | Open | M0.2 | Engineering |
