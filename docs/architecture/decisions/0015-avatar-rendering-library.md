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
| Scout style | `plush`, an original DiceBear style in `src/lib/avatars/`: felt-textured body shapes (`cloud`, `frog`, `cone`, `heart`, `pebble`, `egg`, `ghost`, `bot`), eyes, optional mouth, eyewear, headwear, bow tie, and blush |

`renderAvatar({ seed, style, size, options })` returns an SVG string and data URI. Option values outside the style's catalogs and colors that are not six-digit hex values are ignored, so options can never inject markup. Output does not depict real people and copies no third-party mascot.

This record selects a rendering library only. It does not decide the avatar catalog, the default avatar, presence-state rendering, or how persona stores an avatar (`avatarKey`, `variant`). Those remain under DEC-028.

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

`src/lib/avatars/__tests__/avatars.test.ts` covers determinism, seed variety, catalog restriction, rejection of unsafe values, and stock-style rendering. `npm run lint`, `npm run typecheck`, and `npm run test` pass.
