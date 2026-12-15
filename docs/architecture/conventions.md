# Architectural conventions

Status: **Established**, except sections explicitly marked **Proposed** or **Open**.

This document captures reusable engineering preferences verified in Velo's written rules and representative implementation. It deliberately does not inherit Velo-specific product behavior. Scout was initialized in M1.1 with no product features; stack-dependent rules are active and follow accepted decision records.

## Established conventions

### Organize by product capability

- Feature code belongs to a feature-owned module, not a global technical-layer bucket.
- A module contains only the layers it needs. Empty scaffolding is avoided.
- Delivery entrypoints such as pages, routes, commands, or handlers stay thin and delegate to the owning module.
- A module must not reach into another module's internals. Promote genuinely shared logic, UI, or client state to an explicit shared area.
- Dependencies point from entrypoints and adapters toward feature logic, not the reverse.

Agent check: before adding a file, identify the capability that owns it and the boundary through which other capabilities use it.

### Make execution boundaries explicit

- Server-only, client-only, background, and external-adapter code must be recognizable from its location and platform marker where the selected stack supports one.
- Client code must not import server-only code except through a framework-supported invocation boundary.
- Authentication, tenancy, and authorization context is resolved on the trusted side. User input does not supply trusted ownership identifiers.
- Network and persistence failures are translated at the boundary into stable application outcomes.

### Validate at trust boundaries

- Boundary functions accept untrusted input and validate it before use.
- Validation rules, limits, normalization, and user-safe messages live with the owning feature.
- Types are derived from schemas and constants when possible rather than restated manually.
- Mutations return explicit success or failure results for expected errors; redirects and unrecoverable faults remain exceptional control flow.

### Separate orchestration from presentation

- Views compose feature components and load the data needed for a screen or interaction.
- Reusable components render state; hooks or equivalent controllers own client orchestration and submission state.
- Data reads and mutations have distinct entrypoints even when they share lower-level services.
- Cross-cutting providers are mounted once at the narrowest scope that serves all consumers.

### Centralize stable language and identifiers

- Routes, query keys, limits, options, error identifiers, and reusable user-facing copy are named constants owned by the relevant feature.
- Inline strings are reserved for truly local, non-repeated text. Localized products store translation keys and messages in the localization system rather than duplicating copy in components.
- Public result types and error identifiers are stable contracts; implementation exceptions are not exposed directly.

### Prefer self-explanatory code

- Use small functions, precise names, and derived types instead of explanatory code comments.
- Delete obsolete code instead of commenting it out.
- Use kebab-case file names and consistent feature-oriented names such as `create-project`, `project-view`, or `use-project` when the language permits.
- If Scout uses TypeScript, the established house style is strict typing, two-space indentation, double quotes, no semicolons, and a source-root import alias. Generated and vendored files keep generator formatting.

### Change persistence deliberately

- Schema changes are reviewable, migration-backed, and shipped before code that depends on them.
- Production schema synchronization must use migrations, not an unreviewed push command.
- Persistence details stay behind feature or shared data-access boundaries; UI code does not query storage directly.
- The accepted database, ORM, and application stack are recorded in [ADR 0001](decisions/0001-validated-application-stack.md). The persistent-intelligence storage direction is recorded in [ADR 0007](decisions/0007-persistent-intelligence-and-context-compilation.md). Their initialization remains outside M0.1, M0.2, and M0.3.

### Keep delivery safe and verifiable

- The deployable branch must build cleanly.
- Run the repository's type and lint checks before handoff once those checks exist.
- Add focused automated tests for high-risk rules and boundaries, following [testing and quality gates](#testing-and-quality-gates); Velo has no application tests, so its absence is not a convention to copy.
- Do not create branches, worktrees, commits, containers, or deployment infrastructure without an explicit request or accepted decision. CI and delivery are limited to the accepted `CI` workflow ([ADR 0024](decisions/0024-container-image-and-dokploy-delivery.md)).
- Runtime secrets belong in environment or platform secret storage; only documented examples belong in the repository.

## M0.2 architecture refinements

Status: **Established**.

1. **Feature module shape.** Organize implementation by the capability owners in [domain modules](domain-modules.md), using the accepted [physical layout](#physical-layout).
2. **Explicit module contracts.** Each module exposes documented commands, queries, events, errors, and invariants. Cross-module calls use that public surface, never deep imports or direct table access.
3. **Thin adapters.** HTTP routes, scheduled tasks, CLI commands, framework pages, and provider integrations validate or translate boundary concerns and delegate to application use cases.
4. **Decision records.** Stack, persistence, identity, deployment, security, runtime, and cross-module dependency choices are accepted through records in `docs/architecture/decisions/`.
5. **Risk-based tests.** Start with domain rules and authorization boundaries, then integration tests for persistence and a small set of end-to-end critical paths. Levels, tooling, and gates are in [testing and quality gates](#testing-and-quality-gates).

## Physical layout

Status: **Established** (DEC-013, accepted 2026-12-07 in M1.1). Locations for domain services, ports, and adapters are **Open** until the first module that needs them. Trigger.dev locations are set by [ADR 0031](decisions/0031-trigger-dev-setup-and-dispatch-port.md) and UploadThing locations by [ADR 0032](decisions/0032-uploadthing-setup-and-file-storage-port.md).

| Path | Holds |
|---|---|
| `src/app/` | Routing only: pages, layouts, and route handlers that delegate to modules |
| `src/modules/<module>/` | One folder per [domain module](domain-modules.md), containing only the needed folders among `@types/`, `constants/`, `data/`, `hooks/`, `server/`, `ui/`, and `validators/`; `server/queries.ts` for reads and `server/actions.ts` for mutations; `data/` holds bundled reference data read only on the server, with its source and license inside the file ([ADR 0037](decisions/0037-geographic-targeting-stage-backend.md)) |
| `src/components/ui/` | Generated shadcn/ui primitives ([ADR 0014](decisions/0014-ui-styling-and-component-foundation.md)) |
| `src/components/`, `src/hooks/`, `src/lib/` | Genuinely shared UI, client hooks, and utilities |
| `src/lib/ai/` | The [assistant AI center](assistant-ai.md): the only code that imports `ai` or `@ai-sdk/*`; feature modules define actions on it |
| `src/lib/pdf/` | The dependency-free PDF engine: WinAnsi fonts and metrics, PDF objects, and generic flow layout with pagination, shared by the resume and delegation policy renderers ([ADR 0043](decisions/0043-delegation-policy-generation-and-approval.md)) |
| `src/lib/trigger/` | The durable dispatch port, the run access port (run-scoped realtime read tokens), their Trigger.dev adapters, the in-memory fakes, and payload helpers; with `src/trigger/` and `trigger.config.ts`, the only code that imports `@trigger.dev/*` |
| `src/lib/uploadthing/` | The file storage port, its UploadThing adapter, the in-memory fake, the private upload route builder, the `/api/uploadthing` handler factory, and typed client components; with `src/app/api/uploadthing/` and module route files, the only code that imports `uploadthing` or `@uploadthing/*` |
| `src/trigger/<module>/<task>.ts` | Thin Trigger.dev task entrypoints with ids `<module>.<task>`, delegating to the owning module (first tasks: `src/trigger/resume/`, [ADR 0033](decisions/0033-validated-resume-stage-backend.md); then `src/trigger/discovery/` and `src/trigger/matching/`, [ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) |
| `src/lib/env.ts`, `src/lib/server-env.ts` | Environment schema (Zod) and the server-only validated environment |
| `src/db/` | Lazy database client (`getDb()`, Neon HTTP) and Drizzle table definitions in `*-schema.ts` files; Better Auth tables in `auth-schema.ts`; `transactional.ts` holds the Neon WebSocket client (`getTransactionalDb()`) for work that needs interactive transactions or advisory locks ([ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) |
| `drizzle/` | Generated, reviewed SQL migrations |
| `scripts/<module>/` | Reproducible build scripts for bundled module data, run by hand (first: `scripts/geography/build-place-reference.mjs`; also `build-country-shapes.mjs`, [ADR 0038](decisions/0038-geographic-targeting-stage-screen.md)); `scripts/targeting/sync-currencies.mjs` fills a reference table from an external list instead ([ADR 0039](decisions/0039-career-objectives-stage.md)) |

Browser-only adapters live in a module's `client/` folder (for example `src/modules/identity/client/auth-client.ts`). Form and button rules are in [Forms and buttons](forms-and-buttons.md).

Tests live in `__tests__/` folders inside the folder of the code they test ([testing and quality gates](#testing-and-quality-gates)). Files under `server/` and `src/db/` start with `import "server-only"` or `"use server"`. Modules are created when they gain their first behavior, never as empty scaffolding.

## Testing and quality gates

Status: **Established** (DEC-011 and DEC-012, accepted 2026-12-07). Integration-database and end-to-end tooling are **Open** until the first test at that level.

| Level | Scope | Tooling | Location |
|---|---|---|---|
| Unit | Domain rules, validation, policy and authority decisions, pure functions | Vitest, `node` environment | `__tests__/<name>.test.ts` in the folder of the code under test |
| Integration | Repositories, migrations, tenant isolation, outbox and inbox | Vitest against a disposable PostgreSQL database named by `SCOUT_TEST_DATABASE_URL`; the suite applies migrations and skips when the variable is unset ([ADR 0048](decisions/0048-discovery-and-matching-foundation.md)) | `server/__tests__/` in the owning module; tests spanning several modules' tables in `src/db/__tests__/` |
| End to end | A small set of critical journeys | Open; decided with the first user-facing journey (M2) | Open |

Rules:

- Test files live only in `__tests__/` folders, never directly beside source files; Vitest only collects `src/**/__tests__/**/*.test.{ts,tsx}`.
- A change that adds or alters a high-risk rule (tenancy, authority, consent, budget, readiness, secret handling, idempotency) includes tests for it in the same change, including the denial path.
- Tests never call real providers or production data; provider ports are replaced with in-process fakes.
- No coverage percentage gate. Milestone exit gates name the acceptance criteria that must pass.

Quality gates: every push and pull request to `main` runs the GitHub Actions `CI` workflow, whose `Verify` job runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` on Node.js 24. `Verify` is the required check. On `main`, `Image` pushes the container image, `Migrate` applies migrations, `Trigger` deploys the Trigger.dev tasks ([ADR 0033](decisions/0033-validated-resume-stage-backend.md)), and `Deploy` calls the Dokploy webhook without waiting for `Trigger` ([ADR 0035](decisions/0035-validated-resume-stage-screen.md)), all with secrets from the `production` environment ([ADR 0024](decisions/0024-container-image-and-dokploy-delivery.md)). Pull requests build the image without pushing and never touch production.

## M0.3 intelligence refinements

Status: **Established**.

1. **Typed memory.** Persist semantic, episodic, procedural, decision, knowledge, and working memory through explicit owner contracts rather than opaque prompt history.
2. **Physical sensitivity separation.** Shared non-personal and tenant-private intelligence use separate owner repositories, tables, indexes, caches, dependencies, and processing state.
3. **Derived retrieval indexes.** pgvector embeddings and cache entries are rebuildable derivatives; canonical records and provenance remain the source of truth.
4. **Reuse before inference.** Validate completed outcomes, exact cache entries, and canonical memory before incremental processing, retrieval, or new model work.
5. **Versioned context and learning.** Context manifests, token budgets, learners, skills, consolidation, and checkpoints pin the versions required for explanation and recovery.

## M0.4 discovery refinements

Status: **Established for documentation contracts**. Source catalogs, per-source compliance approval, numeric policies, and runtime activation remain **Open**.

1. **Source review precedes retrieval.** A registry entry is not permission by itself; each source operation requires current policy approval, explicit bounds, and a kill switch.
2. **Escalate by evidence gap and cost.** Reuse and native structured/static retrieval precede bounded crawl, browser rendering, AI extraction, and external search. Every escalation has a reason and reserved cost.
3. **Preserve source truth.** Every extracted field links to immutable source evidence and a versioned method. AI output is an untrusted proposal; unknown facts stay unknown.
4. **Keep shared and private discovery separate.** Public GDE records and derivatives cannot contain tenant data; email discoveries and derivatives remain PAR-private.
5. **Match deterministically first.** Structured constraints, freshness, geography, and PostgreSQL full-text search precede optional pgvector reranking. Similarity cannot satisfy eligibility.
6. **Make crawls recoverable and measurable.** Bounded work, checkpoints, idempotency, actual cost receipts, and freshness validation are required before enabling recurring sync.

## M0.5 agent runtime refinements

Status: **Established for documentation contracts**, except items marked **Proposed** or **Open** in the [Agent Runtime specification](agent-runtime.md).

1. **Keep identity separate from work.** Persistent agent, authentication session, agent session, mission, occurrence, and execution are distinct records; only the trusted identity/ownership contracts establish scope.
2. **Treat schedules as wake-ups.** Scout mission and execution state plus the transactional outbox are canonical; Trigger.dev is an at-least-once durable adapter.
3. **Plan from memory and deterministic rules first.** Reuse validated artifacts, compile a versioned provenance-bearing context, and invoke inference only for bounded unresolved work.
4. **Pin executable contracts.** Missions and skills are versioned; execution checkpoints retain compatible readers; provider tools are declared capabilities with normalized contracts.
5. **Authorize each effect at its boundary.** Planning or prior approval does not grant future authority; recheck current policy, consent, mode, capability, budget, and idempotency immediately before side effects.
6. **Bound work and recover from commits.** Logical work keys, fenced concurrency claims, atomic reservations, checkpoints, and reconciliation make duplicate delivery safe.
7. **Separate hard entitlements from resource policy.** The five-hour weekly ceiling is binding; reset semantics and numeric internal limits remain unresolved and cannot be guessed.
8. **Keep execution optionalities explicit.** Daytona is not required; no workspace is enabled without an accepted isolation and resource policy.

## M0.6 trust and security refinements

Status: **Established for documentation contracts**, except items marked **Proposed** or **Open** in [Trust and Security](trust-security/README.md).

1. **One policy authority.** Every private operation and external effect uses the central deterministic control plane; user interface, model, route, skill, worker, and adapter logic cannot grant authority independently.
2. **No implicit consent.** Agreement acceptance, delegation-policy approval, privacy acknowledgement, connector scopes, action-class consent, and per-action approval are separate, versioned records.
3. **Bind approvals to exact effects.** Human approvals and short-lived grants identify tenant, action, recipient/target, final payload hash, relevant versions, and expiry; changes invalidate them.
4. **Revoke before cleanup.** Revocation, account deletion, and kill-switch activation deny new work first, invalidate unused grants, stop queued work, and reconcile unavoidable in-flight effects.
5. **Treat external data as untrusted.** Uploaded and retrieved content and model output cannot change facts, permissions, policy, or execution state; deterministic validation gates every effect.
6. **Keep evidence minimal and recoverable.** Audit evidence explains decisions without becoming an unrestricted personal-data archive. Deletion covers derived indexes and provider copies under an accepted retention policy.
7. **Fail closed on unknown security choices.** Missing retention, provider configuration, sandbox, recipient, or legal requirements are not filled with guessed defaults.

## M0.7 economics refinements

Status: **Established for documentation contracts**, except items marked **Proposed** or **Open** in [Economics and resource management](economics/README.md).

1. **Two economies.** User entitlements (autonomous seconds, features) and internal resource controls (tokens, money, provider calls, concurrency) are separate; neither relaxes the other, and users never see internal money.
2. **Reserve, then spend.** Every expensive unit holds all applicable dimensions, sized for worst-case in-flight duration and maximum model output, before it starts.
3. **Ledgers are truth.** Append-only, idempotent ledgers own balances; metrics and provider consoles are projections or reconciliation inputs.
4. **Scope before work.** Each unit carries one cost scope; shared costs never reach a user, and tenant costs are never reclassified as shared.
5. **Reuse is the first cost control.** No-op detection, completed outcomes, shared indexing, caches, memory, incremental processing, and deterministic skills precede inference.
6. **Degrade coverage, never safety.** Degradation is deterministic and visible; control-plane commands, deletion, audit, and export remain available, and evidence quality never drops.
7. **Entitlements and billing grant no authority.** Plans are closed, versioned policy inputs bounded by product ceilings; billing is a disabled port.

## M0.8 integration refinements

Status: **Established for documentation contracts**, except items marked **Proposed** or **Open** in [Integrations](integrations/README.md).

1. **Scout names the operation.** Ports and skills use Scout capability keys; vendor endpoints and broker action slugs live only in adapters with pinned versions.
2. **Verify before enabling.** Provider facts become dated verification records with sources and expiry; terms, pricing, or major adapter changes disable the capability until re-verified.
3. **Request the narrowest scope per capability.** Never request scopes for future features; prefer sensitive over restricted scopes when a capability allows it.
4. **Receive, then process.** Verify signatures on the raw body, commit an inbox receipt before acknowledging, and treat notifications as cursors.
5. **Free is a budget.** Free tiers and included allowances are partitioned provider budgets; native and reuse paths come first.
6. **No silent fallback.** Fallbacks are configured, compatible, and visible; identity-bound actions have none.
7. **Say `unknown` when unsure.** Without idempotency or reconciliation, an uncertain external effect goes to the user instead of being retried.

## M0.10 agent experience refinements

Status: **Established for documentation contracts**, except items marked **Proposed** or **Open** in [Agent identity and experience](agent-experience/README.md).

1. **Persona is presentation.** Identity, persona, and model binding are separate owners; persona never feeds a decision service.
2. **Closed catalogs over free text.** User-customizable agent traits are versioned catalog values; user text is data, never instructions.
3. **Structured disclosures.** Warnings, unknowns, costs, and approval facts are structured fields the interface renders, so no style can drop them.
4. **Interfaces are not authorities.** Conversation, notifications, and animations call or project the same owner contracts; free text never approves.
5. **Project, never anticipate.** Presence, activation, and notifications render committed state only.
6. **Equivalent paths.** Every immersive interaction has an accessible equivalent with identical outcomes.

## Velo-specific choices not inherited automatically

Several technologies first observed in Velo were independently selected for Scout in [ADR 0001](decisions/0001-validated-application-stack.md). That decision does not import Velo's App Router layout, UI libraries, styling, providers, onboarding implementation, tenancy model, deployment configuration, or product domain. M0.10's onboarding and agent experience are specified for Scout alone and do not reuse Velo's onboarding.

## Open questions

Every unresolved convention, product, legal, security, operations, and engineering decision is tracked once, with an owner and the milestone it blocks, in the [decision register](../decision-register.md). Do not resolve an item by implementing it.

## Verification basis

Originally verified on 2026-12-07 from:

- `C:\Users\PKT\.codex\AGENTS.md` and `C:\Users\PKT\.codex\RTK.md` for global project instructions.
- `D:\Projects\velo\AGENTS.md` and `D:\Projects\velo\CLAUDE.md` for declared engineering preferences.
- Velo's `package.json`, `tsconfig.json`, ESLint configuration, recent Git history, and documentation.
- Representative Velo routes, module types/constants/validators/actions/hooks/components/views, shared providers, database schemas, and data-access files.
- The empty Scout workspace, which contained only an empty `.dist/` directory and was not a Git repository.

The Codex persistent memory database was available but contained zero memory records. No additional personal preferences were inferred from caches, logs, or unrelated projects.

**Re-verified during the M0 audit (2026-12-07)** against a local Velo checkout at commit `24efcd0`:

| Convention | Evidence | Result |
|---|---|---|
| Feature modules under a source root | `src/modules/<module>/` with 22 modules; Velo `AGENTS.md` "Modules" section | Confirmed |
| No cross-module internals; shared code in shared areas | Velo `AGENTS.md`: share through `src/lib`, `src/components`, `src/hooks` | Confirmed |
| Server-only marking | Velo `AGENTS.md`: `server/` files start with `import "server-only"` or `"use server"` | Confirmed |
| Thin route entrypoints | Velo `AGENTS.md`: `src/app` is routing only | Confirmed |
| Strict TypeScript and `@/` alias | `tsconfig.json`: `"strict": true`, `"@/*": ["./src/*"]` | Confirmed |
| Double quotes, no semicolons, two-space indentation | Velo `AGENTS.md`; 9,048 double-quoted and 0 single-quoted module imports | Confirmed |
| Kebab-case files, constants-owned copy, derived types | Velo `AGENTS.md` naming and copy rules | Confirmed |
| No code comments | Velo `AGENTS.md` | Confirmed; also a global user rule |
| No application tests | No `*.test.*` or `*.spec.*` files in Velo | Still true; not a convention to copy |

Velo now also has CI (GitHub Actions, container image, deployment); Scout does not inherit CI or deployment choices. Velo's `AGENTS.md` prescribes Zod, `drizzle-zod`, and React Hook Form; Scout accepted Zod in M1.1 (DEC-014), and `drizzle-zod` and React Hook Form remain tracked in the decision register.

The physical module shape taken from Velo was accepted in M1.1; see [physical layout](#physical-layout).
