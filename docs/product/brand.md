# Brand

Status: **Established** 2026-12-07 (requested explicitly by the product owner).

## Name

The brand name is written **Scout.**, with a period, in logos, the document title, and brand placements. Running prose may write "Scout".

## Mark

A cream loupe (magnifying glass) in a dark rounded tile: the lens is a disc with a thin dark inner ring that marks its frame, and its handle runs to the lower right. Diagonal slices across the handle's axis (`////`) cut the glass inside the ring only, so the frame stays whole. The lens's lower-right cap is blue and flows straight into the blue handle as one shape. *Scout* means *éclaireur*, the one who goes ahead and spots opportunities; the loupe is that search, and the blue cap is the opportunity it finds.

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
