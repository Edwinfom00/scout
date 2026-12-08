# 0027: Agent persona stage

Status: **Accepted**
Date: 2026-12-08

## Context

Stage 2 of the [onboarding journey](../agent-experience/onboarding-journey.md#2-stages), "Meet and personalize your agent", is complete when a persona version is confirmed; keeping the defaults counts (BR-071). The [persona contract](../agent-experience/identity-and-persona.md#3-persona-contract) defines the fields, closed catalogs, server-side validation, versioning, and lifecycle. Stages 0 and 1 exist ([ADR 0025](0025-onboarding-shell-and-base-notice-stage.md), [ADR 0026](0026-ai-processing-consent-stage.md)). The avatar catalog and its default `scout` are accepted ([ADR 0015](0015-avatar-rendering-library.md)). Personality presets, the accent palette, and the name length (DEC-028) are Proposed or Open, as is the contrast target (DEC-029); conversation languages (DEC-027) were Open until this request. Tenants, the persistent agent, and activation do not exist.

The user requested the next onboarding step on 2026-12-08.

## Decision

Accepted by the user's request on 2026-12-08.

| Concern | Choice |
|---|---|
| Module | New PAR module `src/modules/agent-persona/`. It depends only on Identity (session) and `src/lib/avatars`. A test fails if it imports Consent, Onboarding, or any decision module, or if any module other than Onboarding imports it |
| Catalogs | `constants/catalog.ts`. Avatars: the eight ADR 0015 presets. **Provisional, pending DEC-028:** personality presets `warm`, `direct`, `analytical` at version 1, with formality, verbosity, and encouragement but no style guide or evaluation reference; accent palette `cobalt`, `sky`, `indigo`, `iris`, `orchid`, `graphite`, each with a light and a dark value and none reserved for danger, warning, or success; name limit of 24 graphemes. Conversation languages: `en` (default) and `fr`, accepted by the user on 2026-12-08 (DEC-027 amended). Introduction template `standard` version 1 with five required statements: AI agent, enabled capabilities (none before activation), limits, stop control, changeable style |
| Default | `Scout`, avatar `scout`, accent `cobalt`, personality `warm`, language `en`. The `cobalt` and `warm` defaults are provisional with DEC-028 |
| Name validation | NFC normalization, trimmed with spaces collapsed; letters, marks, digits, and single spaces, hyphens, or apostrophes between them; no mixing of Latin, Cyrillic, and Greek; reserved names (for example Admin, System, Operator, Support, Scout Support) rejected after folding case, accents, and common look-alike letters and digits, per word and joined. The name is stored and rendered as text |
| Validation result | `personaChoicesSchema` (Zod) accepts only the five choices and rejects unknown keys, so preset version, template, creator, and owner come from the server. Rejections return stable codes per field (`name_reserved`, `unknown_accent_color`, …) and nothing is rewritten |
| Record | Table `agent_persona_version` (migrations `0006`, `0007`): per-user `version` (unique with `user_id`), the five choices, pinned preset and template versions, `created_by` (`user` or `system_default`), session, time. Updates are refused by trigger. Deletes cascade from `user`, because persona is not a consent record and retention is Open. Rows are keyed by `user_id` until tenants and agents exist |
| Lifecycle | Each confirmation that changes anything inserts a new version; confirming the same choices records nothing. `created_by` is `system_default` when the choices equal the defaults. The latest version is reported as `draft`; `active`, `superseded` on activation, and `deleted` wait for activation and the deletion workflow |
| Events | `agent_persona.drafted` is logged as a structured line, as Consent changes are, until the outbox exists |
| Onboarding progress | Stage 2 is available. A confirmed version completes it. Progress derivation reads only `confirmed` or `not_confirmed`, never a persona value |
| Entrypoints | Agent Persona: `confirmPersona` action; `getMyPersonaStatus`, `getMyPersonaHistory`, `getPersonaCatalog` queries. Onboarding: `confirmAgentPersona`, which maps errors and passes field codes through |
| Interface | Step 03 shows a live preview (avatar ringed in the accent color, name, personality, and the introduction filled with the name), then the name field, an avatar grid, accent swatches, personality cards with a sample line, and the language select. One submit button and a "Use the defaults" action. After confirmation, the summary screen shows a persona receipt with "Edit", and step 04 as not yet available. Avatars are rendered on the server as SVG data URIs. Copy is English and French |

## Consequences

- Stage 2 can be completed in production; unlike stages 0 and 1, it has no draft gate, because persona is presentation and records no consent.
- Changing a provisional catalog value later is a new preset, palette, or template version. Stored versions keep the pinned values, and the interface falls back to the default for a key it no longer offers.
- AXP-005 (preset evaluation) and the contrast check for the palette are not met; both need DEC-028 and DEC-029. AXP-003 and AXP-006 apply when inference and capability registries exist; today the introduction is a fixed template that claims no capability.
- When Identity provisions tenants and agents, persona rows need `tenant_id` and `agent_id`, and activation must mark the confirmed version `active`.

## Alternatives considered

- **Wait for DEC-028.** Rejected by the request. The values are provisional catalog entries with versions, so accepting DEC-028 later changes data, not structure.
- **Store a mutable persona row.** Rejected: the contract requires immutable versions and history.
- **Keep persona in Onboarding.** Rejected: [domain modules](../domain-modules.md) assigns persona to Agent Persona, and keeping it separate preserves the dependency rule.
- **Render avatars in the browser.** Rejected: server rendering keeps DiceBear out of the client bundle.

## Verification

`persona.test.ts` covers accepted and rejected names (length in graphemes, characters, mixed scripts, reserved and look-alike names), catalog rejection, free-text personality and client-supplied fields, and catalog integrity. `persona-service.test.ts` covers defaults recorded as `system_default`, custom versions, new versions per edit with history, no-op confirmation, field codes, user isolation, store failure, and sink failure. `persona-boundaries.test.ts` checks the dependency rule. `onboarding-progress.test.ts` covers stage 2. `npm run lint`, `npm run typecheck`, `npm run test` (300 tests), and `npm run build` pass. Migrations `0006` and `0007` were applied to the development database on 2026-12-08.
