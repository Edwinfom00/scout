# Development documentation

Status: **Established** for M1.1 project initialization (2026-12-07). Tests and CI are not configured yet (DEC-011, DEC-012).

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
| Database | Neon through `@neondatabase/serverless` (HTTP) and Drizzle ORM; migrations with Drizzle Kit |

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

Add every new variable to the Zod schema in `src/lib/env.ts` and to `.env.example`. Server code reads the validated `serverEnv` from `src/lib/server-env.ts`, which is server-only. The application builds without `DATABASE_URL` while no route imports the database.

## Commands

| Purpose | Command |
|---|---|
| Run the application at `http://localhost:3000` | `npm run dev` |
| Lint | `npm run lint` |
| Type check (generates route types first) | `npm run typecheck` |
| Production build | `npm run build` |
| All three checks, in order | `npm run check` |
| Serve the production build | `npm run start` |
| Generate a migration from `src/db/*-schema.ts` | `npm run db:generate` |
| Apply migrations | `npm run db:migrate` |
| Browse the database | `npm run db:studio` |

`db:generate` reports "No schema files found" until the first table is defined. Schema changes ship as reviewed migrations in `drizzle/`; there is no `db:push` script.

## Adding UI primitives

```sh
npx shadcn@latest add <component>
```

Generated files land in `src/components/ui/` and keep generator formatting. Add only the primitives a milestone needs.

## Handoff checks

Run `npm run check` before handoff and report anything that could not run.
