# 0014: UI styling and component foundation

Status: **Accepted**
Date: 2026-12-07

## Context

[ADR 0001](0001-validated-application-stack.md) selects Next.js and TypeScript for the application but no styling system or component library. The conventions state that Velo's UI libraries and styling are not inherited automatically. M1.1 project initialization needs a styling foundation before any interface is built.

## Decision

Accepted by the user's M1 initialization request on 2026-12-07:

| Concern | Technology | Constraint |
|---|---|---|
| Styling | Tailwind CSS 4, compiled through `@tailwindcss/turbopack` | CSS-first configuration in `src/app/globals.css`; no JavaScript Tailwind config |
| Components | shadcn/ui on Base UI primitives (`base-nova` style, neutral base color, CSS variables, Lucide icons) | Components are generated into `src/components/ui/` only when a milestone needs them; generated files keep generator formatting |

The component configuration lives in `components.json`, with aliases matching the `@/` source-root import alias.

This record does not select the visual design, theme tokens beyond the generator defaults, fonts, motion, or the M0.10 persona accent palette (DEC-028).

## Consequences

- Shared UI primitives live in `src/components/ui/`; feature UI stays in its owning module.
- Generated shadcn/ui files are vendored output: they are not reformatted to house style.
- Adding a primitive is a generator command, not a new dependency decision, unless it introduces a new third-party package outside this record.

## Alternatives considered

- Radix UI primitives for shadcn/ui: not chosen, to match the Velo `base-nova` configuration the user asked to follow.
- No component library: rejected; onboarding and the control plane need accessible primitives (DEC-029).

## Verification

Initialized in M1.1. `npm run lint`, `npm run typecheck`, and `npm run build` pass with the configuration in place.
