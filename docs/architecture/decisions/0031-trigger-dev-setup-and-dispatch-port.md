# 0031: Trigger.dev setup and durable dispatch port

Status: **Accepted**
Date: 2026-12-09

## Context

[ADR 0004](0004-durable-events-execution-and-realtime.md) and [ADR 0006](0006-provider-ports-and-deployment-topology.md) chose Trigger.dev for durable dispatch behind an adapter, and the roadmap lists the Trigger.dev adapter in the M1 remainder. The conventions left the location of Trigger.dev task entrypoints **Open**. On 2026-12-09 the user asked to set up Trigger.dev with the shared, reusable pieces later work needs, and to stop there. The user also asked for a Trigger.dev project named `scout`.

DEC-016 (the Trigger.dev plan) is Open. The outbox, inbox, execution records, and the Execution module do not exist yet.

## Decision

| Concern | Choice |
|---|---|
| Project | Trigger.dev Cloud project `scout` (`proj_xzjdmbeortychintzfee`) in the user's organization. This creates no paid plan and does not resolve DEC-016 |
| Packages | `@trigger.dev/sdk` (runtime), `@trigger.dev/build` and the `trigger.dev` CLI (development), all pinned to exactly `4.9.4` so the CLI and SDK cannot drift |
| Configuration | `trigger.config.ts` at the root: `dirs: ["./src/trigger"]`, Node runtime, 900-second maximum duration, three attempts with exponential backoff (1 to 30 seconds), no retries in development. An esbuild plugin resolves `server-only` to its empty module so tasks can reuse server code |
| Task entrypoints | `src/trigger/<module>/<task>.ts`. Each is a thin adapter: it validates its payload and calls the owning module's server code. Task ids are `<module>.<task>` in kebab case (`TASK_ID_PATTERN`). No task exists yet |
| Dispatch port | `src/lib/trigger/durable-dispatch.ts` declares `DurableDispatcher` with `dispatch` and best-effort `cancel`. It imports no SDK type. A request names a task id, a payload of scalar values, a required `workKey` used as the Trigger.dev idempotency key, and optional `delayUntil`, `concurrencyKey`, and up to 10 tags. Outcomes are results, never exceptions: `unconfigured`, `invalid_request`, `rejected` (4xx except 408, 425, 429), or `unavailable` (network, 408, 425, 429, 5xx), so the future outbox can keep intent pending |
| Adapter | `src/lib/trigger/trigger-dispatcher.ts` implements the port with `tasks.trigger` and `runs.cancel`. `getDurableDispatcher()` in `src/lib/trigger/dispatcher.ts` (server-only) builds it from `getTriggerEnv()` and fails closed with `unconfigured` when the variables are unset |
| Payloads | `durableTaskPayload` in `src/lib/trigger/task-payload.ts` builds a strict Zod object of opaque identifiers (`opaqueId`), numbers, and booleans, so content cannot ride in a payload ([agent runtime](../agent-runtime.md)) |
| Test fake | `createInMemoryDispatcher()` records dispatches and cancellations, returns the same run for a repeated work key, and can fail the next call |
| Environment | One optional variable, `TRIGGER_SECRET_KEY` (`tr_dev_`, `tr_stg_`, `tr_prod_`, or `tr_preview_`), validated in `src/lib/env.ts`. Scout uses Trigger.dev Cloud, so no API URL is configured |
| Scripts | `npm run trigger:dev` and `npm run trigger:deploy` |
| Import boundary | Only `src/lib/trigger/`, `src/trigger/`, and `trigger.config.ts` import `@trigger.dev/*`. Modules depend on the port |
| Tooling | `.trigger` is ignored by Git. ESLint and TypeScript skip `.agents/`, `.claude/`, and `.trigger/`, which hold vendored agent skills and CLI state |

## Consequences

- The outbox, inbox, execution records, scheduler, and realtime remain in the M1 remainder. Nothing dispatches yet.
- `trigger dev` refuses to build until the first task exists under `src/trigger/`.
- Tasks run on Trigger.dev, not in the Dokploy image. Their variables, such as `DATABASE_URL`, must be set in the Trigger.dev dashboard. `trigger deploy` was not part of CI; [ADR 0033](0033-validated-resume-stage-backend.md) added the `Trigger` job.
- Moving the CV import ([ADR 0030](0030-cv-import-and-optional-profile-sections.md)) to a task still needs file storage the worker can reach.

## Alternatives considered

- **`npx trigger.dev init`.** Not used: it scaffolds an example task and an `src/trigger` layout without Scout's port, environment validation, or import boundary.
- **Tasks inside `src/modules/<module>/tasks/`.** Rejected: Trigger.dev bundles every file under `dirs`, so pointing it at `src/modules` would bundle UI and server code as tasks.
- **The `react-server` build condition for `server-only`.** Rejected: it also changes how React and other packages resolve in tasks.
- **Throwing SDK errors to callers.** Rejected: dispatch failure is an expected, retryable outcome for the outbox ([messaging and execution](../messaging-and-execution.md)).

## Verification

`trigger-dispatcher.test.ts` (with the SDK mocked) and `durable-dispatch.test.ts` cover the idempotency key, option mapping, refusal of invalid requests without a network call, error classification, cancel results, the unconfigured fail-closed path, the in-memory fake, and payload strictness. `env.test.ts` covers the secret key. A temporary task that imported `getDurableDispatcher` was built by `trigger dev` into a local worker in the `scout` project, which shows that the config, the path alias, and the `server-only` resolution work. The task was then deleted. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass.
