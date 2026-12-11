# 0038: Geographic targeting stage screen and map

Status: **Accepted**
Date: 2026-12-09

## Context

[ADR 0037](0037-geographic-targeting-stage-backend.md) built the stage 5 backend: the versioned geographic target, server-side place resolution, and MapLibre-ready GeoJSON. The [onboarding journey](../agent-experience/onboarding-journey.md#5-stage-5-the-globe) requires an interactive MapLibre globe with an equivalent non-map path, and support for reduced motion. The tile source, external geocoder, and boundary data are Open (DEC-026). Public OSM tile and Nominatim servers are not production dependencies (INT-053).

On 2026-12-09 the user requested the stage 5 screen: an immersive MapLibre GL JS globe with smooth zoom, location search, selectable countries and cities, radar animations, persistent selections, destinations, priorities, remote work, relocation, and visa sponsorship, all connected to the existing backend. The user required open data sources, no paid map provider, responsive layouts, reduced motion, and no code comments.

## Decision

| Concern | Choice |
|---|---|
| Dependency | `maplibre-gl` 6 (BSD-3-Clause) is the only new dependency. Only client components in `src/modules/onboarding/ui/components/` import it, and only through a dynamic `import()` inside an effect. The worker is bundled as a static asset (`setWorkerUrl` with `new URL(..., import.meta.url)`). A boundary test enforces this |
| Map data | No tile server. The style uses only GeoJSON sources: country shapes, a generated graticule, and draft radius areas. Country shapes come from Natural Earth 1:50m Admin 0 Countries (public domain, retrieved 2026-12-09), merged by ISO alpha-2 code and rounded to 2 decimals by `scripts/geography/build-country-shapes.mjs` into `src/modules/geography/data/country-shapes.json` (237 countries and 3 areas without a code). `GET /api/geography/country-shapes` serves it, prerendered, with public caching. It contains no personal data, so it needs no session. Each shape carries a label anchor (centroid of its largest polygon) and a size rank. No glyphs or sprites are loaded: country names are HTML labels in the interface language (`Intl.DisplayNames`). Larger countries appear from zoom 2.1, then from 3, and the smallest from 4.2, and only labels in view are rendered |
| Cities | Removed on 2026-12-11 with the globe: the map draws no city dots, and `GET /api/geography/cities` no longer exists. Cities are added through search only |
| DEC-026 | Unchanged. The bundled shapes are display-only and provisional. They never decide eligibility, and the saved target still uses `PlaceDirectory` identifiers. Detailed basemap tiles and region boundaries still wait for DEC-026 |
| Map | Since 2026-12-11 a flat Mercator map replaces the globe, at the user's request. It is display-only: country fills show destination, remote, and avoided countries through feature state, radius areas are geodesic polygons computed on the client, and chosen cities, regions, and pinned areas show a static marker with their name. The selected place shows a label with its radius. It opens framed on the chosen places, or on the whole world when there are none. Hovering a country highlights it, and selecting it adds or removes it in the current mode (in Remote mode it toggles the remote country). No auto-rotation, city dots, or pin dropping. Controls: zoom in, zoom out, fit my places, and show the whole world. The mode switch, with a count per mode, and the search field float at the top of the map |
| Interaction | Map modes Destinations, Remote, and Avoid decide what a search or a country selection adds. Search uses `searchGeographyPlaces` (bundled GeoNames, English and French); picking a result adds it and moves the map to it. Showing or selecting a place in the list also moves the map to it. Pinned areas from earlier drafts are still shown and editable, but new pins cannot be dropped |
| Equivalent path | Country selection on the map has a search equivalent: search and the lists (target cards with radius, priority, and per-place arrangements, work arrangement with remote countries, relocation, and declared work authorization) are the only inputs and produce the `confirmGeographyStage` input |
| Layout | From `xl`, the map fills the whole stage below the header, and the onboarding frame drops its padding for a `data-immersive-stage` child. The left panel (back action, restored draft, title, section menu with completion state, save action) and the right panel (the active section) float over the map, each scrolling on its own, and each can be hidden and shown again; the overlays and map framing then use the freed space. The mode switch, search, and hint sit between them, and the map keeps chosen places clear of the panels. Below `xl`, the panels stack around a map of fixed height |
| Reduced motion | `prefers-reduced-motion` replaces fly-to animations with camera jumps |
| Draft | The draft is persisted on the device with zustand (`scout.onboarding.geography-draft`), keyed by user and base version, as the profile stage does. It is cleared on save. The client sends only place identifiers (`country:`, `region:`, `city:`, `point:` rounded to 4 decimals). Includes are omitted while no physical arrangement is accepted |
| Errors | Server issue codes are shown next to their fields and flagged on their section. Failures show the stage error copy, and nothing is saved |
| Onboarding | `geography` is an available stage. The overview carries the stage view and draft key. "Up next" shows a geography receipt with an edit action and now points to career objectives |

## Consequences

- Stage 5 can be completed in the interface. Because no tile source is used, close zoom shows country shapes and markers only, without streets or labels.
- The country shapes add about 1.5 MB, served once and cached. Coarse 1:50m coastlines are a display limitation only.
- Detailed tiles chosen later under DEC-026 can be added as another source without changing the saved target or the interaction model.

## Alternatives considered

- **Public OSM, MapTiler, or Mapbox tiles.** Rejected: public servers are excluded (INT-053), and paid providers were excluded by request.
- **Satellite imagery (NASA Blue Marble).** Deferred: large raster assets would need reprojection and add weight for decoration only.
- **Boundaries inside the client bundle.** Rejected: a cached route keeps the shapes out of JavaScript.

## Verification

`npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. `geography-draft.test.ts` covers the draft-to-input mapping against the server schema, moves between lists, remote and relocation rules, arrangement filtering, radius rules, round-tripping a saved target, point rounding, and issue mapping. `country-shapes.test.ts` covers data provenance, code coverage against the directory, and the route response. `geography-boundaries.test.ts` checks that MapLibre is imported only by onboarding client components. `onboarding-progress.test.ts` covers geography availability. The original globe was checked in the browser by the user during development; screen reader and contrast audits are not done (DEC-029).
