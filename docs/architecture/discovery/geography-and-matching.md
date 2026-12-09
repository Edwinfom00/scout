# Geography and matching

Status: **Established for M0.4**. Place-data providers, detailed work-authorization policy, numeric scoring weights, and thresholds remain **Open**.

## Ownership

MapLibre is the client-side map renderer and interaction surface selected by ADR 0001. It is not a geocoder, policy engine, authorization source, or canonical geography store. PAR Geography owns normalized tenant targets, selected countries/cities/areas, radii, remote preferences, exclusions, and user-declared work-authorization facts. The GDE stores source-derived opportunity location and work-mode evidence. PAR Matching consumes the published opportunity projection and private target/profile queries; it owns private reasons, scores, and recommendation state.

Shared GDE indexing is not personalized. User targets, map viewports, country selections, match outcomes, and private search terms are not sent to GDE or indexed as public facts.

## Geography contract

```text
GeographicTarget.v1 {
  targetId
  tenantId
  includeCountries[]: ISO-3166-1 alpha-2
  includePlaces[]: {
    placeId
    countryCode
    displayName
    latitude
    longitude
    placeKind: city | region
    radiusKm?
  }
  excludePlaces[]
  remotePreference: onsite | hybrid | remote | any
  remoteEligibleCountries[]
  maxCommuteKm?
  relocation: willing | unwilling | discuss | unknown
  workAuthorization[]: {
    countryCode
    status: authorized | requires-sponsorship | unknown
    evidence: user-declared | user-confirmed
  }
  version
}
```

Coordinates and normalized place identifiers come from an explicitly configured geocoding/place-data port and are validated server-side. User-drawn MapLibre geometry is untrusted input: validate coordinate ranges, supported geometry type, size/vertex limits, and target ownership before saving. M0.4 does not choose a geocoding vendor, a spatial extension, or legal work-authorization interpretation. Store the minimum canonical geometry needed; do not treat display geometry as authority.

Opportunity location fields distinguish:

```text
OpportunityLocation.v1 {
  workplaceMode: onsite | hybrid | remote | unspecified
  physicalPlaces[]
  remoteEligibleCountries[]
  remoteTimeZones?
  relocationOffered: yes | no | unknown
  workAuthorization: {
    sponsorship: offered | not-offered | unknown
    eligibleCountries[]
    evidenceReferences[]
  }
}
```

`remote` is not equivalent to worldwide eligibility. Missing countries, sponsorship statements, time zones, or location remain unknown. User-declared authorization and source-published requirements are separate evidence and cannot be inferred from nationality, residence, or map selection. Scout reports stated requirements; it does not give legal advice.

### Implemented contract (M2.10)

**Established** by [ADR 0037](../decisions/0037-geographic-targeting-stage-backend.md); it refines `GeographicTarget.v1` without changing its ownership rules.

- Target content (`schemaVersion` 1) is stored per user in `geographic_target_version`: `workArrangements`; `includes[]` (`place`, `radiusKm`, `priority`, `arrangements`); `excludes[]` (`place`, `radiusKm`); `remote.eligibleCountries`; `relocation` (`stance`, `countries`); `workAuthorizations[]` (`countryCode`, `status`, `evidence: user_declared`); `unknownSponsorship` (`review` or `exclude`). `remotePreference` is replaced by the arrangement set and per-place arrangements; `maxCommuteKm` by per-place radii.
- Place identifiers are `country:<ISO>`, `region:<ISO>.<GeoNames admin1>`, `city:<GeoNames id>`, and `point:<lat>,<lon>`, resolved by the `PlaceDirectory` port in `src/modules/geography/`. Each record pins the `place_data_version` it was validated against. Opportunity places must be resolved through the same port before matching.
- Discovery and Matching use `toGeographicPrefilter` (bounding-box and code prefilters) and `evaluateLocationFit` (rule version `geography-fit.1`) from the Geography module, and read targets through `server/geography-reads.ts`. `OpportunityLocation` input is `workplaceMode`, `physicalPlaces[]` (`placeId`, `countryCode`, `regionCode`, `latitude`, `longitude`), `remoteEligibleCountries[]`, and `sponsorship` (`offered`, `not_offered`, `unknown`).
- Polygons are not supported yet; radius areas are.

## Deterministic-first matching funnel

```mermaid
flowchart LR
    I[Published opportunity IDs and versions] --> S[Current status, provenance, freshness]
    S --> H[Hard role, employment, exclusion and salary constraints]
    H --> G[Country/city/radius and remote eligibility]
    G --> F[PostgreSQL full-text lexical retrieval]
    F --> V[Optional tenant-scoped pgvector rerank]
    V --> R[Deterministic score, reason codes, concerns]
    R --> U[Private PAR recommendation]
```

The matching query follows this order:

1. **Candidate authorization and scope:** load only GDE-published opportunities and the authenticated tenant's own versioned targets/profile. Verify that every candidate is public and the observed opportunity version is available.
2. **Evidence and freshness:** remove closed, removed, unverifiable, or purpose-stale listings from actionable results. Discovery display may label stale facts, but stale facts cannot qualify for Autopilot.
3. **Hard deterministic constraints:** apply required role/seniority/employment constraints, explicit exclusions, compensation bounds where known, and source/user policy. An unresolved required condition returns unknown/review, not an AI guess.
4. **Geography and work eligibility:** match country/city/radius and onsite/hybrid/remote rules. Apply explicit remote-eligible-country and stated work-authorization requirements. A known incompatibility excludes; unknown sponsorship or eligibility is surfaced as a concern or review condition.
5. **Lexical candidate retrieval:** use PostgreSQL full-text search over normalized opportunity text and target terms. Structured filters stay authoritative; lexical rank is relevance evidence, not an eligibility override.
6. **Optional semantic rerank:** use pgvector over rebuildable derived embeddings only to order candidates that passed required deterministic checks or to suggest additional review candidates. Apply trusted private scope before tenant-vector candidate selection. Public opportunity embeddings remain public; profile/target vectors remain private.
7. **Explainable result:** store the GDE opportunity ID/version, target/profile versions, rule and ranking versions, evidence references, stable reason codes, concerns, and freshness used. Do not send private match explanations, targeting terms, or outcomes to GDE.

Full-text search is the required initial retrieval method; pgvector is a supplementary signal, not a replacement for lexical retrieval, a second canonical store, or a hard gate. If vector search is unavailable, lexical/structured matching remains available with a degraded-ranking label when applicable. If lexical search is unavailable, do not claim a complete match result; return a stable degraded/unavailable outcome.

No numeric score, weight, vector dimension, similarity cutoff, geodesic approximation, or matching quality threshold is invented here. Version the chosen deterministic rules and ranking configuration. For coordinates, use validated bounding-box prefilters and a documented deterministic distance calculation; a PostGIS dependency requires a later accepted decision.

## Invariants

1. The map client never decides eligibility or writes trusted location/work-authorization facts.
2. Unknown source fields remain unknown; AI similarity cannot create legal eligibility or satisfy a hard constraint.
3. A recommendation captures exact opportunity, source, target, profile, and rule versions.
4. Private profile/target vectors, queries, matches, and feedback never enter public GDE indexes or metrics.
5. Vector availability affects ranking completeness, not canonical facts, tenant isolation, or deterministic eligibility.
6. An opportunity that requires current primary-source verification is refreshed or blocked before an external action.
