# Business rules

Status: **Confirmed**, except rules explicitly marked **Proposed**.

## Access and readiness

- **BR-001:** Operational features are unavailable until mandatory onboarding is complete.
- **BR-002:** Completion requires mandatory notice acknowledgements, a recorded AI processing consent decision, a confirmed agent persona, a validated profile, at least one valid CV, at least one target, geographic preferences, an approved delegation policy, acceptance of the current professionally reviewed AI Delegation Agreement, and a selected mode.
- **BR-003:** A connected tool is optional for onboarding but mandatory before an action that depends on it.
- **BR-004:** Blocking profile or CV contradictions prevent onboarding completion; unknown non-blocking facts remain visibly unknown.
- **BR-005:** Agreement acceptance, delegation-policy approval, privacy acknowledgement, AI processing consent, connector authorization, action-class consent, and per-action approval are separate. Limited onboarding access may be used to review and accept the current reviewed agreement, but operational workspace access remains blocked until all required gates pass.

## Discovery and opportunity data

- **BR-010:** Discovery order is authorized native source, current Scout index, approved external-search fallback, then user-supplied URL or record.
- **BR-011:** An external action requires a current primary-source check when the source supports one.
- **BR-012:** Canonical opportunities are shared; user-specific matches and activity are never shared.
- **BR-013:** Deduplication preserves all source records and selects one canonical opportunity.
- **BR-014:** Closed, removed, stale, or unverifiable opportunities are labeled accordingly and excluded from Autopilot action.
- **BR-015:** LinkedIn operations are unavailable until individually verified; no generic LinkedIn authorization is implied.

## Intelligence and learning

- **BR-020:** Intelligence is classified as verified fact, user preference, explicit feedback, outcome, or inference.
- **BR-021:** Every learned item records provenance, time, confidence or verification state, and last use.
- **BR-022:** User corrections override inference. Verified evidence overrides unsupported inference.
- **BR-023:** Learning may change ranking or drafting but may not expand consent, connector scope, policy, or execution budget.
- **BR-024:** Users can inspect, correct, and delete personal intelligence.

## Skills and execution

- **BR-030:** Every executable skill declares version, input and output schema, required consent, allowed modes, cost class, side effects, idempotency behavior, and escalation conditions.
- **BR-031:** A durable task pins the skill and policy versions used to plan it.
- **BR-032:** Every external side effect uses an idempotency key and checks action history before retry.
- **BR-033:** Revocation or mode reduction stops queued work and pauses running work at the next safe checkpoint.
- **BR-034:** Failed or partial work remains inspectable and resumable; it is never reported as complete.

## Modes, consent, and policy

- **BR-040:** Discovery has no external side-effect authority.
- **BR-041:** Copilot requires approval of the exact external action and its final content.
- **BR-042:** Autopilot requires an approved policy plus explicit consent for each action class and connected-tool scope.
- **BR-043:** Consent is specific, informed, recorded, revocable, and checked at execution time.
- **BR-044:** Policy approval cannot waive truthfulness, platform restrictions, cost controls, or mandatory escalation rules.
- **BR-045:** A material profile, target, connector, or action-scope change marks the delegation policy for review before affected Autopilot actions continue.

## Budget and internal cost controls

- **BR-050:** Each user receives at most five hours of autonomous execution per week. Discovery browsing by the user and Copilot editing time do not consume this budget; autonomous background work does.
- **BR-051:** A task must estimate time and cost class before starting and must not start if its safe checkpoint cannot fit within remaining limits.
- **BR-052:** When time is exhausted, new autonomous work queues in a paused state and running work stops at a safe checkpoint.
- **BR-053:** Internal controls include provider rate limits, model token limits, bounded retries, task concurrency limits, caching, opportunity deduplication, source quotas, circuit breakers, and operator kill switches.
- **BR-054:** Internal monetary thresholds are not user-visible entitlements and may be stricter than the five-hour limit.
- **BR-055:** Cost optimization never permits lower-quality evidence, fabricated data, skipped consent checks, or duplicate action.
- **BR-056 (Proposed):** The weekly budget resets Monday at 00:00 in the user's configured timezone; changing timezone does not grant an early reset.
- **BR-057 (Proposed):** Waiting on providers, scheduled delays, and paused-for-user time do not count as execution; active model, tool, and orchestration time does.
- **BR-058 (Proposed):** Execution time lost to a Scout-attributable fault is credited back to the current period; a credit never exceeds the time charged for the failed work or raises the period above five hours.

## Free-first model

- **BR-060:** The MVP provides onboarding, profile and CV validation, geographic targeting, Discovery, Copilot, bounded Autopilot, templates, and opportunity management without a required subscription.
- **BR-061:** Free-first does not promise unlimited model, search, storage, connector, or compute usage.
- **BR-062:** Monetization, paid tiers, and purchasable budget extensions require a later product decision.
- **BR-063 (Proposed):** The free tier serves one individual's own career search; operating Scout for other people for payment, resale, and recruiter or agency use are not permitted. Requires professional legal review.
- **BR-064 (Proposed):** Multiple accounts to multiply quota, automated access outside the product interface, and bulk extraction of the shared opportunity index are not permitted. Enforcement is an audited operator decision, never a model judgment alone, and never deletes user data.
- **BR-065 (Proposed):** An entitlement decrease or downgrade deletes no data and charges nothing retroactively; excess active missions pause until the user selects which remain active.

## Agent identity and experience

Added in M0.10. Detail is in [agent identity and experience](../architecture/agent-experience/README.md).

- **BR-070:** AI processing consent is recorded before any tenant-private inference and names providers, processing locations, data classes, and purposes. Revoking it pauses the agent without deleting data. Whether a decline can still reach activation is **Open**; **Proposed:** it cannot.
- **BR-071:** Each agent has exactly one active persona version. Accepting the default persona completes the persona gate.
- **BR-072:** A generated CV is a valid CV only when every claim links to a verified or user-confirmed profile fact and the user approves the rendered version.
- **BR-073:** Persona and personality change only the phrasing of Scout's own messages to the user. They never change authority, policy, consent, mode, budget, escalation, ranking, recommendation selection, notification timing, required disclosures, or external communications.
- **BR-074:** Persona choices come from closed catalogs. Free-text personality instructions are not accepted.
- **BR-075:** External communications are sent as the user and never signed with the agent's name or avatar.
- **BR-076:** Conversation cannot approve an external action, raise mode, broaden consent, approve policy, or raise a limit. Approvals use an explicit control bound to the exact proposal.
- **BR-077:** Interactive conversation is user-initiated and does not consume the weekly autonomous budget; background work started from a conversation does (BR-050).
- **BR-078:** Proactive recommendations are in-app items. Acting on one follows the current mode and approval rules. A dismissed recommendation does not return unless its evidence materially changes.
- **BR-079:** Control notifications and pending intervention notifications cannot be muted. Pending interventions never resolve to approval by expiry or inaction.
- **BR-080:** Agent presence reflects committed state only. Scout never shows activity or success that has not occurred.
