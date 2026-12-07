# 0024: Container image and Dokploy delivery

Status: **Accepted**
Date: 2026-12-07

## Context

DEC-015 left the hosting platform Open, and DEC-012 limited CI to the `Verify` job until it was decided. The user asked for a Docker image of Scout and continuous delivery to a self-hosted Dokploy server through its deployment webhook.

## Decision

Accepted by the user's request on 2026-12-07. It resolves DEC-015 for the hosting platform and the production delivery path only.

| Concern | Choice |
|---|---|
| Hosting | One Dokploy **Application** with source type Docker, pulling `ghcr.io/edwinfom00/scout:latest`, auto deploy enabled |
| Build output | `output: "standalone"` in `next.config.ts` |
| Image | Multi-stage `Dockerfile` on `node:24-alpine`: `deps` (`npm ci`), `builder` (`npm run build`), `runner` (standalone server and `.next/static` only, user `node`, port 3000). The build needs no secrets; runtime variables come from Dokploy |
| Release identity | Build argument `SCOUT_RELEASE` (the commit SHA), validated by `parseReleaseEnv` in `src/lib/env.ts` and defaulting to `development` |
| Health | `GET /api/health` returns `{ status, release }`, is dynamic, touches no database or provider, and backs the image `HEALTHCHECK` |
| Registry | GitHub Container Registry. Tags `latest` (default branch) and `sha-<commit>`; SBOM, max-mode provenance, and a GitHub build attestation |
| Pipeline | `.github/workflows/ci.yml`: `Verify` → `Image` (built on every pull request, pushed only from `main`) → `Migrate` (`npm run db:migrate`) → `Deploy` (Dokploy webhook) |
| Environment | GitHub environment `production` holds secrets `DATABASE_URL` and `DOKPLOY_WEBHOOK_URL`, and variable `PRODUCTION_URL` |
| Webhook call | `POST` with `X-GitHub-Event: push` and `{ ref, head_commit: { id, message } }`. A Docker-source application without image fields in the payload redeploys its configured image; only HTTP 200 counts as accepted |
| Release check | When `PRODUCTION_URL` is set, `Deploy` polls `/api/health` until `release` equals the commit SHA, failing after 10 minutes |

## Consequences

- Migrations run before the new image is deployed, so every migration must stay backward-compatible with the version still serving traffic.
- A failed `Verify`, `Image`, or `Migrate` job stops the release; nothing reaches Dokploy.
- Rollback: set the Dokploy image to an earlier `sha-<commit>` tag and redeploy. Schema changes are not rolled back.
- `latest` is mutable. The `sha-` tags and attestations identify what ran.
- The webhook URL is a bearer credential and lives only in the `production` environment.
- Regions, environments beyond production, backups, recovery objectives, and preview deployments remain **Open** under DEC-015.

## Alternatives considered

- **Dokploy builds from Git.** Rejected: builds would bypass `Verify` and spend server resources.
- **Dokploy API (`application.deploy`) with an API key.** Rejected for now: the webhook needs no application identifier and carries a narrower credential.
- **Run migrations at container start.** Rejected: Drizzle Kit is a development dependency outside the standalone output, and replicas would race.

## Verification

`npm run lint`, `npm run typecheck`, `npm run test` (178 tests, including `parseReleaseEnv`), and `npm run build` pass. The standalone server answers `/api/health` with the configured release. The image build, push, migration, and webhook steps are verified by the first `main` run of `CI`.
