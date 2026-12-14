# Brand

Status: **Established** 2026-12-07 (requested explicitly by the product owner).

## Name

The brand name is written **Scout.**, with a period, in logos, the document title, and brand placements. Running prose may write "Scout".

## Mark

A cream briefcase (the shape of the Opportunities icon) in a dark rounded tile, with a dark flap line and clasp. A blue loupe sits on its lower-right corner and cuts into it: a dark gap separates the loupe's ring and handle from the briefcase, and a small cream glint marks the glass. *Scout* means *éclaireur*, the one who goes ahead and spots opportunities; the loupe is that search, and the briefcase is the opportunity it finds.

| Token | Value | Use |
|---|---|---|
| Ink | `#121212` | Tile background, loupe gap, flap and clasp |
| Brand blue | `#2f6bff` (dark theme `#5b8bff`) | Loupe ring and handle, wordmark period, `--brand` / `text-brand` |
| Cream | `#f5f2ea` | Briefcase, glass glint |

## Assets

| Asset | Path |
|---|---|
| Mark component | `src/components/brand/scout-mark.tsx` (`ScoutMark`) |
| Wordmark and lockup | `src/components/brand/scout-logo.tsx` (`ScoutWordmark`, `ScoutLogo`) |
| SVG icon | `src/app/icon.svg` (source of truth for raster icons) |
| Favicon | `src/app/favicon.ico` (16, 32, 48 px) |
| Apple touch icon | `src/app/apple-icon.png` (180 px, square tile) |

Regenerate `favicon.ico` and `apple-icon.png` from `icon.svg` whenever the mark changes. The wordmark uses the app's Geist Sans in semibold with tight tracking.
