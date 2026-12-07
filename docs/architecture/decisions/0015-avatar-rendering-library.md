# 0015: Avatar rendering library

Status: **Accepted**
Date: 2026-12-07

## Context

The agent persona needs an avatar drawn from a closed, Scout-released catalog ([identity and persona](../agent-experience/identity-and-persona.md)). The avatar catalog and its style are still **Proposed** (DEC-028). The user asked to install DiceBear and, because no stock DiceBear style looks like soft plush mascots, to add a custom style built on it.

## Decision

Accepted by the user's request on 2026-12-07:

| Concern | Choice |
|---|---|
| Rendering engine | `@dicebear/core` 9: deterministic, seed-based SVG generation with no network or storage |
| Stock styles | `@dicebear/collection`, exposed through `renderAvatar` as `bottts`, `botttsNeutral`, `funEmoji`, `shapes`, and `thumbs` |
| Scout style | `plush`, an original DiceBear style in `src/lib/avatars/`: felt-textured bodies (`cloud`, `frog`, `cone`, `heart`, `pebble`, `egg`, `ghost`, `bot`, `pin`, `star`, `blob`, `flower`), eyes, and optional mouth, eyewear (`glasses`, `sunglasses`, `visor`, `monocle`), headwear (`beret`, `headphones`, `antenna`, `sprout`, `explorer`, `cap`, `beanie`), neckwear (`bowtie`, `scarf`, `binoculars`), blush, and freckles |
| Scout catalog | Eight fixed presets in `scout-avatars.ts`: `scout`, `pathfinder`, `lookout`, `navigator`, `trailblazer`, `sprout`, `scholar`, `dreamer`. Each pins every trait, so a preset renders identically for any seed |
| Default avatar | `scout`: an orange map-pin body with sparkle eyes, smile, blush, explorer hat, and teal scarf. Chosen by the user on 2026-12-07 |

`renderAvatar({ seed, style, size, options })` returns an SVG string and data URI. `renderScoutAvatar({ key, size, texture })` renders a catalog preset, defaulting to `scout`; `isScoutAvatarKey` validates a stored `avatarKey`. Option values outside the style's catalogs and colors that are not six-digit hex values are ignored, so options can never inject markup. Output does not depict real people and copies no third-party mascot.

The preset keys are candidates for the persona `avatarKey`. This record does not decide presence-state rendering, the `variant` field, or the rest of DEC-028 (personality presets, accent palette, name length).

## Consequences

- Avatars render on the server or the client with no provider, upload, or model call.
- The same seed and options always produce the same SVG; `renderAvatar` randomizes element IDs so several avatars can share a page.
- The `plush` texture uses SVG filters. `texture: false` gives a flat version for very small sizes.
- Presence states (DEC-028, [presence](../agent-experience/presence-transparency-and-intervention.md)) are not yet modeled by the style.

## Alternatives considered

- Stock DiceBear styles only: rejected; none produces the soft, three-dimensional mascot look requested.
- Hand-drawn static image set: rejected for now; it cannot vary deterministically per seed.
- Model-generated avatars: not offered (DEC-105).

## Verification

`src/lib/avatars/__tests__/avatars.test.ts` covers determinism, seed variety, catalog restriction, rejection of unsafe values, stock-style rendering, exact rendering and uniqueness of every Scout preset, and the default. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass.
