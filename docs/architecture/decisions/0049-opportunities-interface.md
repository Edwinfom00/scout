# 0049: Opportunities feed and discovery interface

Status: **Accepted** for M3.2
Date: 2026-12-15

## Context

M3.1 ([ADR 0048](0048-discovery-and-matching-foundation.md)) delivered discovery and matching with authenticated server actions but no screen. The overview still showed the interim "discovery is not available yet" card from [ADR 0046](0046-interim-workspace-overview.md). On 2026-12-15 the user asked for the interface: a feed styled like LinkedIn posts, an opportunity detail page, search runs with live status and history, learned preferences, discovery statistics, and an overview preview. The work is frontend only, plus the smallest backend additions the screens need. The M3 entry decisions stay unresolved, and this slice resolves none of them.

## Decision

| Concern | Choice |
|---|---|
| Owner | The Matching module owns the screens: `ui/components/`, `ui/views/`, client hooks and pure display logic in `hooks/`, and the search-terms form schema in `validators/search-form.ts`. Workspace composes the three-column page (`workspace/ui/components/opportunities-layout.tsx`), which reuses the overview's profile sidebar, and embeds the overview preview |
| Routes | `/opportunities` (feed), `/opportunities/[opportunityId]` (detail page rather than a sheet, so that a match can be linked and opened from the overview), and `/opportunities/history`. Each route reads its parameters inside a Suspense boundary, as Cache Components require. The Opportunities entry in the workspace navigation is enabled |
| Reads | Server components read through `matching/server/queries.ts` (`server-only`): feed page, detail, latest run, history, insights (statistics and learned signals), and overview preview. Identity comes from `getCurrentSession`, and no query accepts a user id. Client components call only `matching/server/actions.ts`; a boundary test enforces both rules |
| Layout | Matches the overview grid: profile sidebar on the left (hidden on mobile), feed in the middle, insights on the right. The middle column starts with a search composer, then a divider row with the total, a Filters button, and a "Sort by" menu |
| Feed post | Header with a monogram logo, organization, department and first place, and age (publication date, or "First seen" when no date was published), plus ••• (more feedback) and × (dismiss). Body: title linking to the detail page, facts (places, arrangement, employment, seniority, pay or "Pay not published", each "not stated" when unknown), and an expandable excerpt. Then freshness and verification badges, a warning for stale or expired listings, the match strip (relevance 0 to 100 labeled as relevance, outcome, confidence, top reasons and concerns as chips), provenance ("Seen on" with every source linked, and a badge when there are several), and an action bar: Save, Interested, Not for me, Applied |
| Logos | Generated monogram only. Favicons are not fetched: proxying them or loading third-party favicon services would contact arbitrary or third-party hosts, which needs its own decision |
| Provenance labels | Localized from the channel and provider in the interface (`careers`, `connector`, `supplied`, `search`) instead of rendering the English `label` from the server. Connector sources read "From your LinkedIn connection" and similar |
| Feedback | One per-card hook with a pure state machine (`hooks/feedback-state.ts`): the state changes immediately, is replaced by the server state on success, rolls back on failure, and offers Undo through `retractOpportunityFeedback`. A second action is ignored while one is pending. No list item is removed on feedback; the card shows its new state |
| Seen state | `markOpportunitiesPresented` is called only for cards marked `isNew` that are at least 60 % visible, in batches after 1.5 s, and an id is retried if marking fails |
| Pagination | Infinite scroll on desktop and mobile: a sentinel 600 px before the end loads the next cursor page. No "Load more" button; a "Try again" button appears only after a failed load. The total is shown above the feed |
| Filters | Every field of `opportunityFilterSchema` except cursor and limit is kept in the URL (`outcome`, `state`, `min`, `mode`, `country`, `q`, `new`, `sort`); defaults are omitted and `outcome=all` means no outcome filter. Filters are edited as a draft in a dialog and applied with "Show results". Sort uses a dropdown menu. No native select is used; countries use the shared searchable `PropertyPicker` |
| Search | The composer submits optional extra terms through `startOpportunitySearch`, validated with the same limits as the server. "Preview search" calls the new `previewOpportunitySearch` action. The latest run is polled every 2 seconds while it is queued or running, and polling stops after five consecutive failures. A queued follow-up or scheduled run is shown as a scheduled follow-up with its expected start (10 minutes after scheduling), is polled every 30 seconds, and does not block a new search. The run shows its state, trigger, time, counters (candidates, evaluated, reused, new matches, sources refreshing), failure reason, Cancel or Resume, and a note when a follow-up search will pick up freshly synced listings. Status changes are announced in an `aria-live` region |
| Errors | Every stable error code has copy. `inputs_missing` links to the profile, career objectives, and geography editors in settings |
| Learned preferences and usage | The right column lists each learned signal with its adjustment, the feedback that produced it, and Withdraw (retraction). It states that feedback never changes the confirmed profile. Statistics show the user's counts, index coverage, and weekly autonomous time used out of the 5-hour ceiling, with the time remaining and the period start (UTC) |
| Detail | Description, responsibilities, requirements, required and preferred skills, languages, education, sponsorship ("Not stated" when unknown), the six score components with weight and score (unknown shown as unknown, never zero), positives, missing requirements, mismatches, review conditions, concerns, quoted evidence, an AI-assisted section only when `evaluation.semantic` exists, career and location fit in plain language, every source with first and last seen dates, the feedback history with retraction, and "Apply on the employer's site" in a new tab. Scout never applies (BR-040) |
| Overview | The interim card is replaced by a preview of up to 3 top new matches (eligible or review, sorted by relevance), the last completed search time, and a link to the feed, in its own Suspense boundary. The rest of the ADR 0046 overview is unchanged |
| Backend additions | 1. `previewOpportunitySearch`, an authenticated action over `previewPlan`. 2. The Matching search adapter (`matching/server/matching.ts`) registers the bundled source catalog before requesting a refresh. Without it, a new environment has an empty registry until the 3-hourly `discovery.refresh-sources` runs, and every search evaluates nothing. Registration is idempotent and never changes a source's review, enabled, paused, or priority state, so DEC-040 gating is unchanged. No contract, schema, or GDE module changed |
| Navigation | The shared workspace navigation resolves each link's active state inside a Suspense boundary, with an inactive link as fallback, because `usePathname` suspends on the dynamic detail route under Cache Components |
| Mobile | The feed comes first. The profile sidebar is hidden below `md` and the insights column below `lg`. An Insights button in the divider row opens them in a bottom drawer. The composer submit is icon-only, its hint is visually hidden, and the latest search collapses to a one-line status that expands on request |
| Localization and style | All copy is under `matching.*` in English and French. shadcn/ui primitives only, `rounded-md` at most, no shadows (menus and dialogs override theirs), light and dark themes, and `motion-reduce` on every animation. The `run-progress` keyframe was added to `globals.css` |

## Consequences

- AC-013 now holds in the interface: every card shows its reasons, concerns, provenance, freshness, and verification.
- The overview card that ADR 0046 marked as interim is replaced. The activity feed and agent card stay interim.
- Searches now populate the registry on first use. Production still fetches nothing, because every bundled source stays `review: pending` and production refuses `DISCOVERY_UNREVIEWED_SOURCES`.
- Each search refreshes at most 10 stale sources, so a new environment needs several searches, follow-ups, or a scheduled refresh before all 27 boards are indexed.
- Logos are monograms until a favicon decision is made.
- Provenance labels are composed in two places: the server `label` (used by agent tools) and the localized interface labels.

## Alternatives considered

- **A detail sheet over the feed.** Rejected: a page can be linked from the overview preview and history and keeps the feed simpler.
- **Third-party favicon services or a favicon proxy.** Deferred: either sends requests to hosts chosen by listings or to a third party. Needs a decision on allow-listing and privacy.
- **A "Load more" button.** Replaced on request by infinite scroll, with a retry button only after a failure.
- **Filters applied on every change.** Replaced on request by a dialog with a draft and "Show results", which avoids one navigation per toggle.
- **Native selects.** Replaced on request by the sort dropdown menu, filter chips, and the searchable country picker.
- **Registering the catalog inside the GDE refresh.** Not done: the GDE modules were out of scope. The Matching adapter calls the existing public `registerBundledSources` command instead.

## Verification

Unit tests cover filter and URL mapping in both directions with the server schema, age reference and its localized formatting, relevance bands and outcome labels, the ban on probability wording in both catalogs, pay display without invented values, provenance labels per channel, unknown components, monograms and hosts, durations, the optimistic feedback transitions including rollback and undo, interest from feedback history, polling stop conditions, resumable and cancellable states, follow-up expectation, and the search-terms form. `matching-ui-boundaries.test.ts` checks that queries are server-only and session-scoped, that client code reaches the server only through server actions, that hooks never carry a user id, and that routes stay thin. The existing boundary test confirms that the new action authenticates. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` results are recorded in the [roadmap](../../roadmap.md#m3-progress).

Browser exercise: the user loaded `/opportunities` in a signed-in development browser against the migrated development database. Screenshots confirmed the layout, the localized copy, the search composer, the statistics card, and a manual search completing as a Trigger.dev run. Every such search evaluated 0 candidates, because the source registry was empty, which led to backend addition 2. No real opportunity card, detail page, feedback action, infinite-scroll page, or dismissal undo has been seen in a browser yet. They need the index to be populated first.

## Amendment 2026-12-15: two-column layout and live search steps

On request, the feed page follows the LinkedIn Jobs layout. This amendment supersedes the Owner, Layout, Filters, Search, Learned preferences, and Mobile rows above where they differ.

- **Layout.** Two columns: a wider left column (`17rem`, `19.5rem` from `lg`) and the feed at the full remaining width. The left column holds the profile card and an actions card (Filters, Latest search, Discovery, What Scout learned, Search history, and "Run a search"). The search-focus and agent cards and the right insights column are gone from this page; the overview keeps them.
- **Modals.** One client provider (`opportunities-workspace.tsx`) holds the open panel and the search state. Filters, Latest search, Discovery statistics, and learned preferences open as dialogs on desktop and bottom drawers on mobile. The feed toolbar opens the same panels, so mobile keeps every action while the left column is hidden.
- **Filters.** Filters use the onboarding `EntryDialog` with a borderless query field and pill toggles for outcome, minimum relevance, workplace mode, countries, your status, sort, and "new only". The toolbar shows each active filter as a removable chip. The URL contract is unchanged.
- **Search.** The text composer and `validators/search-form.ts` are removed until search terms are redesigned; "Run a search" calls `startOpportunitySearch({})`. While a run is active, a banner above the feed and the Latest search dialog show the elapsed time, animated counters, and four steps derived from the counters by `searchRunStepsOf`: preparation, source refresh, reading and evaluating, and in-depth analysis. A banner reports the outcome when the run ends.
- **Backend.** To make progress visible, `runSearch` now checkpoints counters after the source refresh and after each AI analysis, and `candidatePageSize` drops from 200 to 50. The checkpoint contract is unchanged, and a cancelled run still stops at its next checkpoint.
