# Brand

Status: **Established** 2026-12-07 (requested explicitly by the product owner).

## Name

The brand name is written **Scout.**, with a period, in logos, the document title, and brand placements. Running prose may write "Scout".

## Mark

A cream disc in a dark rounded tile, cut by diagonal slices that run toward the upper right, with a blue cap on that edge. The slices read as motion; the blue cap stands for the opportunity Scout is heading to.

| Token | Value | Use |
|---|---|---|
| Ink | `#121212` | Tile background, slice gaps |
| Brand blue | `#2f6bff` (dark theme `#5b8bff`) | Disc cap, wordmark period, `--brand` / `text-brand` |
| Cream | `#f5f2ea` | Disc body |

## Assets

| Asset | Path |
|---|---|
| Mark component | `src/components/brand/scout-mark.tsx` (`ScoutMark`) |
| Wordmark and lockup | `src/components/brand/scout-logo.tsx` (`ScoutWordmark`, `ScoutLogo`) |
| SVG icon | `src/app/icon.svg` (source of truth for raster icons) |
| Favicon | `src/app/favicon.ico` (16, 32, 48 px) |
| Apple touch icon | `src/app/apple-icon.png` (180 px, square tile) |

Regenerate `favicon.ico` and `apple-icon.png` from `icon.svg` whenever the mark changes. The wordmark uses the app's Geist Sans in semibold with tight tracking.
