# 0039: Career objectives stage

Status: **Accepted**
Date: 2026-12-11

## Context

Stage 6 of the [onboarding journey](../agent-experience/onboarding-journey.md#2-stages), "Career objectives", is complete when at least one role target is saved with seniority, employment, compensation, and exclusions where known (FR-004, AC-004). [Domain modules](../domain-modules.md) assign roles, seniority, employment, compensation, and exclusions to PAR Targeting. [Geography and matching](../discovery/geography-and-matching.md) requires hard role, seniority, employment, exclusion, and salary constraints to run deterministically before geography, with unresolved conditions returned as review, never guessed. Work arrangements (onsite, hybrid, remote) are already owned by the geographic target ([ADR 0037](0037-geographic-targeting-stage-backend.md)) and are not repeated here.

The user requested stage 6, server and screen, on 2026-12-11 with these choices: optional pay with a floor and a target and a rule for roles that do not publish pay; a deterministic `career-fit.1` contract for later Discovery and Matching; role and skill suggestions from the confirmed profile without inference; and currencies read from an external list stored in the database, never hard-coded and never converted.

## Decision

| Concern | Choice |
|---|---|
| Module | `src/modules/targeting/` gains its first record. It depends only on Identity; only Onboarding reads it until Discovery and Matching exist. A test fails otherwise |
| Content (`schemaVersion` 1) | 1 to 10 `roles` (`id`, `title`, up to 8 `alternativeTitles`, non-empty `seniority` from `entry`, `junior`, `mid`, `senior`, `lead`, `principal`, `manager`, `director`, `executive`, and `priority` `primary`, `preferred`, `acceptable`); non-empty `employmentTypes` from `full_time`, `part_time`, `contract`, `freelance`, `temporary`, `internship`, `apprenticeship`; up to 15 `industries` and 30 `skills` as preferences; `compensation` or `null` (`currency`, `period` `year`, `month`, `day`, `hour`, `minimum`, optional `target` ≥ minimum, `unpublished` `review` or `exclude`); `exclusions` of up to 30 title keywords, 30 organizations, and 15 industries. Text is trimmed, whitespace-collapsed, and de-duplicated case- and accent-insensitively; catalog sets are stored in catalog order. Limits are provisional constants pending DEC-045 |
| Validation | Zod plus cross-field checks with stable issue codes per field path: `required`, `invalid_value`, `too_many`, `too_long`, `roles_required`, `seniority_required`, `employment_required`, `duplicate_role`, `conflicting_term` (an excluded industry that is also wanted, or an excluded keyword inside a wanted title), `unknown_currency`, `amount_out_of_range`, `range_inverted`. Unknown fields are refused |
| Currencies | Table `currency` (migration `0017`): code, name, numeric code, minor units, ISO 3166 country codes, source publication date, sync time. It is filled by `npm run currencies:sync` (`scripts/targeting/sync-currencies.mjs`), which downloads the official ISO 4217 list published by SIX, drops fund codes and entries used by no country, maps country names to codes through the bundled GeoNames country names, `Intl.DisplayNames`, and a short alias table for ISO short names, and upserts in one transaction. `--dry-run` parses without writing. The application never calls the source at run time: a `CurrencyDirectory` port reads the table through an in-process cache (one hour, one request in flight, failures and an empty table not cached). A saved currency must exist in the table; otherwise `unknown_currency`, and an unreadable or empty table returns `currency_data_unavailable` without saving. Pay without a currency check is never stored |
| No conversion | Amounts are stored in the currency and period the user chose. Nothing converts currencies or reads exchange rates; a test fails on such code |
| Record | Table `career_objectives_version` (migrations `0015`, `0016`): per-user `version`, `schema_version`, `objectives` JSON, SHA-256 `content_hash` over the canonical content, session, time. Updates are refused by trigger. Deletes cascade from `user` while retention is Open (DEC-033). Confirming identical content records nothing |
| Operations | Server action `confirmCareerObjectives` and queries `getMyCareerObjectivesStatus` and `listCurrencies` require a session where they read private data. Onboarding adds `confirmCareerObjectivesStage`, which also requires every earlier stage to be finished (`stage_locked`). Failures return `store_unavailable` or `currency_data_unavailable` |
| Onboarding gate | A confirmed record completes stage 6 in progress derivation; `getCareerObjectivesGateForUser` gives version and hash for readiness. `career_objectives` joins the available stages |
| Events | `targeting.objectives_confirmed` is logged with counts, contract types, and whether pay is set, never titles, organizations, or amounts, until the outbox exists |
| Fit contract | `evaluateCareerFit(objectives, OpportunityRole)` under rule version `career-fit.1` returns `eligible`, `review`, or `excluded` with reason, review-condition, concern, and exclusion codes, matched role ids, and best priority. Exclusions: excluded organization, title keyword, or industry; known seniority or contract outside the target; published pay below the minimum; unpublished pay when the user chose `exclude`. Review: no title or alternative title matched as a whole phrase, unpublished pay under `review`, a different currency, or periods that cannot be compared without an assumption (only year and month convert, by 12). Concerns: unknown seniority, unknown contract, pay under the target |
| Screen | `CareerObjectivesStage` (step 07): roles with title, levels, other titles, and priority; contract chips; optional pay with currencies from the table, those used in the user's geographic target countries listed first and preselected; focus and deal-breaker term lists; one-tap suggestions from confirmed profile titles and skills; a live search brief beside the form with the save action; draft persisted on the device; first invalid field scrolled into view; a receipt with edit on the summary page. English and French copy |

## Consequences

- Stage 6 can be completed with pay unset even when the currency table is empty or unreachable; setting pay needs `npm run currencies:sync` to have run against the database.
- The currency list changes only when the sync runs. A currency withdrawn from ISO 4217 stays in the table and in saved records; the sync never deletes rows.
- Matching cannot compare pay across currencies or between hourly, daily, and yearly pay. Those roles go to review rather than being excluded on a guess.
- When tenants exist, objective rows need `tenant_id`.

## Alternatives considered

- **A hard-coded currency list or `Intl.supportedValuesOf`.** Rejected on request: the list must come from an external source and live in the database.
- **REST Countries.** Rejected: versions before v5 were withdrawn and v5 requires an account and an API key.
- **Calling a currency API at run time.** Rejected: it adds a run-time dependency and a failure mode to every save; the reference data changes a few times a year.
- **Exchange-rate conversion for matching.** Rejected on request and because a rate is a time-dependent assumption that would silently change eligibility.
- **Repeating work arrangements here.** Rejected: the geographic target owns them, per place.
- **AI role suggestions.** Deferred: suggestions come from confirmed profile facts only, so no inference or consent check is needed.

## Verification

`targeting-service.test.ts` covers normalization, version creation, no-op confirmation, new versions, the gate, user isolation, every blocking code, unknown fields, currency checks against the stored list, unavailable currency data, store failures, and sink failures. `currency-directory.test.ts` covers cache reuse, expiry, shared requests, and uncached failures and empty tables. `career-fit.test.ts` covers each exclusion, review condition, and concern, phrase matching, and period comparison without currency conversion. `targeting-boundaries.test.ts` covers dependencies, readers, server markers, authentication, stage gating, no network, model, or exchange-rate code, and persona exclusion. `career-objectives-draft.test.ts` and `career-objectives-stage.test.ts` cover amount parsing, draft round trips, suggestions, and currency choices. `onboarding-progress.test.ts` covers stage 6. The sync script was run with `--dry-run` against the list published 2026-09-17: 155 currencies, every country-bound entry mapped. Migrations `0015` to `0017` were generated and not applied.
