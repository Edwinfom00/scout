# 0001: Validated application stack

Status: **Accepted**
Date: 2026-12-07

## Context

Scout requires an interactive web application, durable autonomous work, AI orchestration, authenticated user data, file ingestion, connected tools, and geographic targeting. M0.1 validates the technologies to use when implementation is authorized.

## Decision

Use:

| Concern | Validated technology | Intended responsibility |
|---|---|---|
| Application | Next.js and TypeScript | Web application, server entrypoints, and typed feature modules |
| Persistence | Neon and Drizzle | PostgreSQL storage, typed access, and migrations |
| Identity | Better Auth | Authentication and session management |
| AI | DeepSeek through the Vercel AI SDK | Model inference and AI orchestration |
| Durable work | Trigger.dev | Scheduled, retryable, checkpointed, and long-running execution |
| Connected tools | Composio | User-authorized third-party tool connections and actions |
| File handling | UploadThing | CV and supporting-document uploads |
| Geographic UI | MapLibre | Interactive target-area selection and visualization |

Daytona is optional and must not become a runtime requirement without a later accepted decision. Native source integrations are preferred for job discovery; external search providers are fallback adapters. LinkedIn capabilities remain disabled until each intended capability is verified for technical, contractual, and policy compliance.

This record selects technologies. It does not authorize dependency installation, application scaffolding, accounts, databases, deployments, or infrastructure initialization.

## Consequences

- Feature boundaries follow the project architectural conventions instead of being derived from vendor SDKs.
- Vendor access is isolated behind adapters so fallbacks and replacements do not change product rules.
- Durable execution, consent checks, budget checks, and audit records must wrap all autonomous tool actions.
- Drizzle schema changes require migrations; client code never accesses Neon directly.
- DeepSeek model identifiers, fallback models, and token limits remain configuration decisions.

## Alternatives considered

- Daytona as mandatory execution infrastructure: rejected for the validated baseline; retained as an optional future isolation environment.
- External search as the primary discovery path: rejected in favor of native-first discovery and Scout's shared index.
- Unverified LinkedIn automation: rejected until capabilities are explicitly verified.

## Verification

Accepted from the user's M0.1 product and stack brief. No technology was installed or initialized by this record.

