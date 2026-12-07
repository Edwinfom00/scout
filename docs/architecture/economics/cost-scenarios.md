# Cost scenarios

Status: **Established as expected-behavior walkthroughs**. Scenarios use no numeric thresholds except the confirmed five-hour ceiling. Charging of waiting time assumes the **Proposed** BR-057 rule; under any other accepted rule only the charged seconds change, not the control flow.

## S1. Daily mission, nothing new

A permanent discovery-and-match mission fires. The source and memory watermarks are unchanged since the last accepted run.

- Path: occurrence key → no-op detection → completed outcome.
- Charged: a few orchestration seconds to `tenant_autonomous`; no tokens or provider calls.
- Expected: `completed` with "no new opportunities"; no-op share rises.

## S2. Daily mission with new opportunities

The GDE has already ingested new canonical opportunities through native sources.

- Path: shared index read (free to tenant) → deterministic eligibility filters remove most → cached match features for unchanged facets → bounded inference only for explanations of the remaining candidates.
- Charged: GDE retrieval to `shared_discovery`; filtering, matching, and explanation inference to `tenant_autonomous`.
- Expected: tokens proportional to surviving candidates, not to index size.

## S3. Popular opportunity seen by many users

Many tenants match the same posting.

- Path: one shared retrieval, extraction, and embedding; each tenant computes only its private match.
- Charged: extraction once to `shared_discovery`; nothing shared to any tenant.
- Expected: shared cost per canonical opportunity unaffected by audience size.

## S4. Autopilot application draft

An approved action class drafts and submits an application.

- Path: canonical profile facts and approved template → one bounded drafting inference → deterministic factuality and recipient checks → pre-action freshness refresh (shared scope) → grant → idempotent submission.
- Charged: drafting and action units to `tenant_autonomous`; freshness refresh to `shared_discovery`.
- Expected: time and tokens recorded in `MissionCostSummary`; a retry after an ambiguous result reconciles first and does not spend again.

## S5. Weekly time runs out mid-execution

A multi-step mission has 40 seconds left in the period; the next unit needs a larger reservation.

- Path: current unit already completed inside its reservation → checkpoint committed → reservation for the next unit denied → settle and release → `blocked` with `weekly_time_exhausted` and a `ResourceSuspension`.
- Expected: user sees time used and the next eligible time. At period open, staggered re-admission reruns freshness, policy, consent, and a new reservation before continuing.

## S6. Concurrent executions race for the last minutes

Two executions of one tenant request reservations at once.

- Path: atomic reservation in fixed dimension order; one wins, the other is blocked.
- Expected: charged time never exceeds 18,000 seconds; no double spend.

## S7. Heavy Copilot user

A user drafts many messages interactively.

- Path: each draft reserves from the tenant internal envelope; weekly time is untouched.
- Expected: at envelope exhaustion, AI drafting shows `ai_drafting_limited` and template-only drafting remains; autonomous missions continue if their own reservations fit.

## S8. Model provider budget reaches the restrict threshold

- Path: provider state moves to `restrict`; shared partition pauses new AI extraction; personal partition admits only user-started and safety work.
- Expected: Discovery labels "extraction paused" for new sources; no unevaluated model substitution; control-plane partition is still available.

## S9. Global cap reached near the end of the period

- Path: platform level becomes `essential`, then `halted` at the hard cap. Running units finish inside reservations and block.
- Expected: users can view data, pause, cancel, revoke, delete, and export; no metered work starts until the next cap period or an audited operator change.

## S10. Worker crash before commit

- Path: lease lost → reaper settles reported segments and releases the remainder → retry with the same work key and a new reservation.
- Expected: no duplicate output; under the **Proposed** BR-058 rule, charged time for the lost attempt is credited.

## S11. Mass reset at the start of a period

Many tenants in one timezone have resource-blocked work.

- Path: lazy period opening plus `QuotaPeriodOpened` → tenant-fair, staggered re-admission under concurrency and global cap.
- Expected: no admission spike beyond configured capacity; queued time not charged.

## S12. Multi-account abuse

One person creates several accounts to multiply quota.

- Path: structural limits and rate limits bound each account; suspected abuse goes to audited operator review.
- Expected: no automatic termination or deletion by model judgment; the **Proposed** commercial-use rules govern the outcome once accepted.

## S13. Timezone change just before reset

- Path: the open period's end stays fixed; the next period lengthens to the first new-timezone boundary at least seven days later (**Proposed** mechanic).
- Expected: no early reset and no extra allowance.
