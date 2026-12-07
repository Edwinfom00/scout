# Scout agent instructions

Scout's application is initialized (M1.1) but has no product features. Its product scope is defined in `docs/product/`, and its validated stack is recorded in accepted architecture decisions. Do not infer behavior beyond those sources or copy unrelated Velo decisions.

Before changing the repository:

1. Read `docs/README.md` and `docs/roadmap.md`.
2. Read `docs/architecture/conventions.md`.
3. Read any accepted decision records relevant to the task.
4. Check `docs/decision-register.md` for unresolved decisions that affect the task, and the roadmap for the active milestone's entry decisions and exit gates. Never resolve a register entry by implementing it.
5. Confirm that the requested milestone authorizes the intended application, dependency, or infrastructure change. An accepted stack decision records direction but does not itself authorize initialization.

Use documentation status precisely:

- **Established** is binding.
- **Proposed** is a candidate, not permission to implement it.
- **Open** means the decision is unresolved.

Agent persona and personality are presentation only. Never make a persona field an input to policy, readiness, budget, ranking, notification scheduling, or escalation, and never place user persona text in a model instruction position.

Keep documents concise, in English, and focused on decisions an implementing agent can act on. Update the documentation map when adding a durable document. Record architectural choices as decision records instead of silently turning proposals into conventions.

Do not create branches, commits, or attribution trailers unless the user explicitly requests them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
