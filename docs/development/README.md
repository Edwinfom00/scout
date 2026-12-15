# Development documentation

Status: **Established** for M1.1 project initialization, tests and CI (DEC-011, DEC-012), and container delivery ([ADR 0024](../architecture/decisions/0024-container-image-and-dokploy-delivery.md)), 2026-12-07.

## Toolchain

Accepted in DEC-010, matching Velo:

| Tool | Version |
|---|---|
| Node.js | 24 or later (`engines` in `package.json`) |
| Package manager | npm, with the committed `package-lock.json` |
| Next.js | 16.4.6 (App Router, Turbopack, Cache Components) |
| React | 19.3.0 |
| TypeScript | 5, `strict`, `@/*` mapped to `src/*` |
| Tailwind CSS | 4.3.3 through `@tailwindcss/turbopack` ([ADR 0014](../architecture/decisions/0014-ui-styling-and-component-foundation.md)) |
| shadcn/ui | `base-nova` style; `components.json` at the root |
| ESLint | 9 with `eslint-config-next` 16.4.6 |
| Validation | Zod 4 (DEC-014) |
| Tests | Vitest 5, `node` environment (DEC-011) |
| Database | Neon through `@neondatabase/serverless` (HTTP) and Drizzle ORM; migrations with Drizzle Kit |
| Authentication | Better Auth 1.7 with the Drizzle adapter ([ADR 0016](../architecture/decisions/0016-better-auth-server-and-social-sign-in.md)) |
| Email | React Email 6 templates in `src/emails/`, sent through Resend ([ADR 0019](../architecture/decisions/0019-email-templates-and-preview.md)) |

## Setup

```sh
npm ci
cp .env.example .env
```

Set `DATABASE_URL` in `.env` to a Neon connection string (`postgres://` or `postgresql://`). `.env` files are ignored by Git; only `.env.example` is committed.

## Environment variables

| Variable | Required | Used by | Notes |
|---|---|---|---|
| `DATABASE_URL` | Yes, for any database access and Drizzle Kit | `src/db/index.ts`, `drizzle.config.ts` | Validated by `src/lib/env.ts`; a missing or non-Postgres URL fails with a named error |
| `BETTER_AUTH_SECRET` | Yes, at the first auth request | `src/modules/identity/server/auth.ts` | At least 32 characters; generate with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Yes, at the first auth request | Same | Application origin, for example `http://localhost:3000`; HTTPS enables secure cookies |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Yes, at the first auth request | Same | Google OAuth client; redirect URI `<BETTER_AUTH_URL>/api/auth/callback/google` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Yes, at the first auth request | Same | GitHub OAuth app; callback URL `<BETTER_AUTH_URL>/api/auth/callback/github` |
| `SCOUT_RELEASE` | No; defaults to `development` | `src/app/api/health/route.ts` | Release identifier reported by `/api/health`; the image sets it to the commit SHA at build time. Letters, digits, `_`, `.`, and `-` only |
| `CONSENT_DRAFT_ACCEPTANCE` | No; defaults to `disabled` | `src/modules/consent/server/consent.ts` | `enabled` lets draft legal documents be accepted for local testing; refused when `NODE_ENV=production` ([ADR 0023](../architecture/decisions/0023-legal-agreement-consent-and-gates.md)) |
| `DEEPSEEK_API_KEY`, `PROFILE_ASSIST_MODEL`, `PROFILE_ASSIST_MAX_OUTPUT_TOKENS`, `PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR` | No; all four or none | `src/modules/professional-profile/server/experience-assist.ts` | Enable "Describe a role" in onboarding stage 3. Unset, the assist is off and manual entry remains. No default model or limit (DEC-034, DEC-035) ([ADR 0028](../architecture/decisions/0028-professional-profile-stage.md)) |
| `TRIGGER_SECRET_KEY` | No | `src/lib/trigger/dispatcher.ts` | Secret key of the Trigger.dev `scout` project environment (`tr_dev_...` for development). Unset, dispatch fails closed with `unconfigured`. Tasks read their own variables from the Trigger.dev dashboard, not from `.env` ([ADR 0031](../architecture/decisions/0031-trigger-dev-setup-and-dispatch-port.md)) |
| `UPLOADTHING_TOKEN` | No | `src/lib/uploadthing/storage.ts`, `src/lib/uploadthing/route-handler.ts` | Token from the UploadThing dashboard (API keys tab), a base64 value holding the API key, app id, and regions. Unset, `/api/uploadthing` answers `503` and storage fails closed with `unconfigured`. Upload routes request private files, which UploadThing allows only on paid plans (DEC-024) ([ADR 0032](../architecture/decisions/0032-uploadthing-setup-and-file-storage-port.md)) |
| `RESUME_ASSIST_MAX_OUTPUT_TOKENS` | No; falls back to `PROFILE_ASSIST_MAX_OUTPUT_TOKENS` | `src/modules/resume/server/resume.ts` | Output-token limit (256 to 8,192) for the AI-assisted wording of a whole master resume. AI assistance also needs the four profile assist variables ([ADR 0033](../architecture/decisions/0033-validated-resume-stage-backend.md)) |
| `RESUME_DOWNLOAD_URL_SECONDS` | No | Same | Lifetime (30 to 3,600 seconds) of a signed download URL for a rendered resume PDF. Unset, downloads are refused with `download_unavailable`, because DEC-024 sets no default lifetime ([ADR 0033](../architecture/decisions/0033-validated-resume-stage-backend.md)) |
| `PROFILE_CV_IMPORT_MAX_OUTPUT_TOKENS` | No; falls back to `PROFILE_ASSIST_MAX_OUTPUT_TOKENS` | `src/modules/professional-profile/server/cv-import.ts` | Output-token limit (64 to 8,192) for each CV import section. A CV with many roles needs more than a single-role description ([ADR 0030](../architecture/decisions/0030-cv-import-and-optional-profile-sections.md)) |
| `DISCOVERY_UNREVIEWED_SOURCES` | No; defaults to `disabled` | `src/modules/discovery/server/discovery.ts` | `enabled` lets sources with `review: pending` sync, for local development. Refused when `NODE_ENV=production`; production syncs only approved sources (DEC-040) ([ADR 0048](../architecture/decisions/0048-discovery-and-matching-foundation.md)) |
| `DISCOVERY_SCHEDULED_RUNS` | No; defaults to `disabled` | `src/trigger/matching/scheduled-searches.ts` | `enabled` lets the hourly task start daily autonomous searches for agents in state `ready`, charged to the weekly budget. Read by the Trigger.dev worker, so set it in the Trigger.dev environment |
| `MATCH_ASSIST_MAX_CALLS_PER_RUN` | No | `src/modules/matching/server/matching.ts` | AI match analyses per search run (1 to 20). Unset, enrichment is off. Also needs the four profile assist variables and the user's AI consent for `opportunity_ranking` (DEC-035) |

Add every new variable to the Zod schema in `src/lib/env.ts` and to `.env.example`. Server code reads validated values through `getServerEnv()` and `getAuthEnv()` in `src/lib/server-env.ts`, which is server-only. Both parse on first use, and `getDb()` and `getAuth()` create their clients on first use, so the application builds and CI runs without any of these variables. Auth variables are validated separately, so Drizzle Kit needs only `DATABASE_URL`.

The auth screens are `/sign-in`, `/sign-in/code`, `/sign-up`, and `/forgot-password`, with French under `/fr` ([ADR 0020](../architecture/decisions/0020-authentication-ui-and-forms.md), [ADR 0021](../architecture/decisions/0021-interface-localization-and-theme.md)); they show an error state until every auth variable above is set.

Email OTP codes need no variable yet. In `npm run dev` (`NODE_ENV=development`), sign-in and password-reset codes are printed to the server log as `auth.otp.development_delivery`; in any other mode no code is delivered until an email sender is wired in ([ADR 0017](../architecture/decisions/0017-email-otp-sign-in.md)).

Apply the auth and consent tables with `npm run db:migrate` against the intended database; generating a migration (`npm run db:generate`) does not connect. Migrations `0002` and `0012` (and the other `*_immutability` migrations) are custom SQL (append-only or immutability triggers) and are not regenerated from the schema.

Registered legal document versions are never edited. To change agreement text, register a new version in `src/modules/consent/constants/legal-documents.ts`, pin its hash from `computeLegalDocumentHash`, and replace `docs/product/ai-delegation-agreement-draft.md` with the output of `renderLegalDocumentMarkdown`. `legal-documents.test.ts` fails until the hash and the review copy match.

## Commands

| Purpose | Command |
|---|---|
| Run the application at `http://localhost:3000` | `npm run dev` |
| Lint | `npm run lint` |
| Type check (generates route types first) | `npm run typecheck` |
| Run tests once | `npm run test` |
| Run tests in watch mode | `npm run test:watch` |
| Production build | `npm run build` |
| Lint, type check, test, and build, in order | `npm run check` |
| Serve the production build | `npm run start` |
| Generate a migration from `src/db/*-schema.ts` | `npm run db:generate` |
| Apply migrations | `npm run db:migrate` |
| Browse the database | `npm run db:studio` |
| Build the container image | `docker build --build-arg SCOUT_RELEASE=$(git rev-parse HEAD) -t scout .` |
| Run the container with local variables | `docker run --rm -p 3000:3000 --env-file .env scout` |
| Liveness and release | `curl http://localhost:3000/api/health` |
| Preview email templates at `http://localhost:3003` | `npm run email:dev` |
| Run Trigger.dev tasks locally (needs `npx trigger.dev login` once) | `npm run trigger:dev` |
| Deploy Trigger.dev tasks by hand (CI runs it on `main`) | `npm run trigger:deploy -- --env prod` |
| Sync the ISO 4217 currency table from the official SIX list into the database in `DATABASE_URL` (`-- --dry-run` parses without writing); run after `db:migrate` and whenever the list is republished | `npm run currencies:sync` |
| Rebuild the bundled country and region data from downloaded GeoNames `countryInfo.txt` and `admin1CodesASCII.txt` (then update `PLACE_DATA_VERSION`) | `node scripts/geography/build-place-reference.mjs <directory> <YYYY-MM-DD>` |
| Run the PostgreSQL integration tests against a disposable database (applies every migration to it) | `SCOUT_TEST_DATABASE_URL=<postgres-url> npx vitest run src/db` |
| Check the live Greenhouse, Lever, and Ashby adapters (three public GET requests, no database) | `SCOUT_LIVE_SOURCES=1 npx vitest run src/modules/discovery/server/__tests__/live-sources.test.ts` |

`db:generate` reports "No schema files found" until the first table is defined. Schema changes ship as reviewed migrations in `drizzle/`; there is no `db:push` script.

## Adding UI primitives

```sh
npx shadcn@latest add <component>
```

Generated files land in `src/components/ui/` and keep generator formatting. Add only the primitives a milestone needs.

## Tests

Place tests in a `__tests__/` folder inside the folder of the code under test, for example `src/lib/__tests__/env.test.ts`. Never put a test file directly beside source files. `vitest.config.mts` collects only `src/**/__tests__/**/*.test.{ts,tsx}` and resolves the `@/` alias. Levels and rules are in [testing and quality gates](../architecture/conventions.md#testing-and-quality-gates).

Database integration tests and live source tests are skipped unless `SCOUT_TEST_DATABASE_URL` or `SCOUT_LIVE_SOURCES=1` is set. Never point `SCOUT_TEST_DATABASE_URL` at a shared or production database: the suite migrates it and writes synthetic rows.

On Windows, run Vitest from a working directory whose drive letter is upper case (`C:\...`). When the shell starts in `c:\...`, Vitest loads two copies of its runner, and every file fails with `Cannot read properties of undefined (reading 'config')`.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request to `main`:

| Job | Runs on | Does |
|---|---|---|
| `Verify` | Every run | `npm ci`, then the steps of `npm run check` |
| `Image` | Every run, after `Verify` | Builds the `Dockerfile`. On `main` only, pushes `ghcr.io/edwinfom00/scout` as `latest` and `sha-<commit>` with SBOM, provenance, and an attestation |
| `Migrate` | `main` only | `npm run db:migrate` against the `production` environment's `DATABASE_URL` |
| `Trigger` | `main` only, after `Migrate` | `npm run trigger:deploy -- --env prod --external-id <commit>` with the `production` environment's `TRIGGER_ACCESS_TOKEN`, so tasks run against the migrated schema ([ADR 0033](../architecture/decisions/0033-validated-resume-stage-backend.md)). Runs independently of `Deploy` in its own non-cancelling concurrency group |
| `Deploy` | `main` only, after `Migrate` | Calls the Dokploy webhook, then waits until `PRODUCTION_URL/api/health` reports the commit SHA. It does not wait for `Trigger`: a Trigger.dev deploy failure never blocks or changes the web deployment, and the web release dispatches to the last deployed task version until `Trigger` succeeds ([ADR 0035](../architecture/decisions/0035-validated-resume-stage-screen.md)) |

Pull requests need no secrets and never reach production.

## Deployment

Scout runs on Dokploy as a Docker-image application ([ADR 0024](../architecture/decisions/0024-container-image-and-dokploy-delivery.md)). One-time setup:

1. In Dokploy, create an **Application** with provider **Docker**, image `ghcr.io/edwinfom00/scout:latest`. If the GHCR package is private, add a `ghcr.io` registry in Dokploy with a GitHub token that has `read:packages`, and select it.
2. In the application's **Environment**, set every variable from the table above with production values. `BETTER_AUTH_URL` is the public HTTPS origin. Leave `SCOUT_RELEASE` and `CONSENT_DRAFT_ACCEPTANCE` unset.
3. In **Domains**, add the public domain with container port `3000` and HTTPS.
4. In **General**, turn on **Auto Deploy**. Copy the **Webhook URL** from the **Deployments** tab.
5. In GitHub, under **Settings → Environments**, create `production` with secrets `DATABASE_URL`, `DOKPLOY_WEBHOOK_URL`, and `TRIGGER_ACCESS_TOKEN`, and variable `PRODUCTION_URL` (for example `https://scout.example.com`). `TRIGGER_ACCESS_TOKEN` is the `prod` environment's secret key (`tr_prod_...`) of the Trigger.dev `scout` project, preferred over a personal access token so deploys are not tied to one account. Add required reviewers there to gate releases by hand.
6. In the Trigger.dev dashboard, set the `prod` environment variables the tasks read: `DATABASE_URL`, `UPLOADTHING_TOKEN`, and, for AI-assisted resumes, the profile assist variables and `RESUME_ASSIST_MAX_OUTPUT_TOKENS`.
7. Push to `main`. Deployment history appears in Dokploy under the commit message, and the task version in Trigger.dev under the commit SHA.

Rollback: change the application's image to `ghcr.io/edwinfom00/scout:sha-<commit>` and press **Deploy**. Set it back to `latest` to resume continuous delivery. Migrations are not reversed.

## Handoff checks

Run `npm run check` before handoff and report anything that could not run.
