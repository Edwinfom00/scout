# 0038: Geographic targeting stage screen and globe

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
| Cities | `GET /api/geography/cities` serves the 4,442 bundled GeoNames cities with at least 100,000 people as GeoJSON points (directory `city:` identifier, name, country, population, tier). Dots appear by tier from zoom 2.8 (at least 2 million people), 3.8 (at least 500,000), and 5 (at least 100,000). Up to 70 HTML name labels are shown, largest first, only on screen. Selecting a dot adds or removes that city in the current mode; in Remote mode it toggles the city's country. City outlines are not drawn (DEC-026) |
| DEC-026 | Unchanged. The bundled shapes are display-only and provisional. They never decide eligibility, and the saved target still uses `PlaceDirectory` identifiers. Detailed basemap tiles and region boundaries still wait for DEC-026 |
| Globe | Globe projection with a transparent sky, an atmosphere glow, and a styled vector Earth. Country fills change through feature state for destination, remote, avoided, and hover. Radius areas are geodesic polygons computed on the client for display. Destinations show HTML radar markers: 1 to 3 pulsing rings by priority, plus a rotating sweep for primary. The selected marker shows a label with its name and radius. Avoided places show a static marker. Idle auto-rotation has a pause control and stops during interaction |
| Interaction | Map modes Destinations, Remote, and Avoid. Pick tools Countries and Drop a pin (a pin gets a 25 km radius). Selecting an already chosen country removes it. Search uses `searchGeographyPlaces` (bundled GeoNames, English and French) and flies to the result. Selecting a marker opens its card |
| Equivalent path | Every globe action has a list or form equivalent: search, target cards with radius, priority, and per-place arrangements, work arrangement with remote countries, relocation, and declared work authorization with unknown-sponsorship handling. Both paths produce the same `confirmGeographyStage` input |
| Layout | A left panel holds the title, a section menu (Target locations, Work arrangement, Mobility & relocation, Visa sponsorship) with completion state, and the save action. The sticky globe sits in the center, and the right panel holds the active section. Below `2xl`, the details panel moves under the menu; below `xl`, the panels stack around the globe. The onboarding frame lets a `data-immersive-stage` child use the full width |
| Reduced motion | `prefers-reduced-motion` turns off auto-rotation, marker pulses, the radar sweep, and fly-to animations (the camera jumps instead) |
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

`npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. `geography-draft.test.ts` covers the draft-to-input mapping against the server schema, moves between lists, remote and relocation rules, arrangement filtering, radius rules, round-tripping a saved target, point rounding, and issue mapping. `country-shapes.test.ts` covers data provenance, code coverage against the directory, and the route response. `geography-boundaries.test.ts` checks that MapLibre is imported only by onboarding client components. `onboarding-progress.test.ts` covers geography availability. The globe was checked in the browser by the user during development; screen reader and contrast audits are not done (DEC-029).
