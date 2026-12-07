# Acceptance criteria

Status: **Confirmed product acceptance criteria**. Numeric quality thresholds not stated here remain open.

## Onboarding and evidence

- **AC-001:** A new user cannot access operational features before completing every mandatory onboarding gate.
- **AC-002:** Scout extracts a CV into structured facts, preserves the source, and shows validation issues with a resolution path.
- **AC-003:** Conflicting blocking facts prevent completion; unknown non-blocking facts are not invented.
- **AC-004:** The user can define at least one role target and a MapLibre geographic target with remote and exclusion preferences.
- **AC-005:** The user can review and approve a versioned delegation policy whose canonical rendering meets the ten-page minimum.
- **AC-006:** The complete current professionally reviewed AI Delegation Agreement is available for review and export; operational workspace access remains blocked until the user affirmatively accepts that exact version.
- **AC-007:** Agreement acceptance, policy approval, privacy acknowledgement, connector scopes, action-class consent, and per-action approval are distinct; declining one does not silently grant another.

## Discovery and index

- **AC-010:** At least one verified native source can ingest opportunities with provenance and retrieval time.
- **AC-011:** Duplicate listings from multiple sources resolve to one canonical opportunity while retaining each source record.
- **AC-012:** Shared opportunity data contains no user profile, match, note, application, or interaction data.
- **AC-013:** Each recommendation shows match reasons, concerns, source, freshness, and verification state.
- **AC-014:** Fallback search is invoked only after native and indexed coverage is determined insufficient and is labeled as fallback-derived.

## Intelligence, skills, and modes

- **AC-020:** A correction persists across sessions, affects later matching or drafting, and remains distinguishable from inference.
- **AC-021:** Deleting a learned preference removes its future influence without altering verified evidence.
- **AC-022:** Every executable skill declares version, schemas, permissions, side effects, cost class, and escalation behavior.
- **AC-023:** Discovery cannot cause an external side effect.
- **AC-024:** Copilot cannot perform an external action without approval of its final content and target.
- **AC-025:** Autopilot cannot start or continue without current policy, action-class consent, connector scope, and budget.

## Connected tools and templates

- **AC-030:** A user can connect, inspect, and revoke a supported Composio tool without exposing credentials to Scout's client UI.
- **AC-031:** Revocation blocks new dependent actions and safely pauses running work.
- **AC-032:** A template can be customized, previewed with resolved variables, versioned, and restricted by mode or purpose.
- **AC-033:** At least one verified connected-tool action completes exactly once and appears in the audit history.

## Durable execution and controls

- **AC-040:** A durable task survives browser closure and resumes from a safe checkpoint after a retryable failure.
- **AC-041:** Replaying or retrying a task cannot duplicate an application, message, or other external side effect.
- **AC-042:** The user can pause, cancel, or resume eligible work and see completed, pending, failed, and blocked steps.
- **AC-043:** Autonomous execution cannot exceed five hours in a week and pauses safely when the budget is exhausted.
- **AC-044:** Cost, concurrency, retry, token, and provider limits are checked before and during execution.
- **AC-045:** Every external action records actor, mode, policy version, consent, skill version, target, outcome, time use, and cost class.

## Safety and conditional providers

- **AC-050:** Scout refuses to create or submit an unsupported professional claim.
- **AC-051:** A material policy conflict pauses execution and cites the rule requiring intervention.
- **AC-052:** No LinkedIn operation is exposed without a capability-specific verification record.
- **AC-053:** Scout remains functional without Daytona, LinkedIn, or an external search provider.

## M0.1 documentation completion

- **AC-060:** Vision, requirements, journeys, features, rules, delegation policy, MVP scope, non-goals, and acceptance criteria are linked from the product index.
- **AC-061:** Confirmed, proposed, open, conditional, and non-goal statements are distinguishable.
- **AC-062:** The validated stack is recorded in an accepted architecture decision without adding application or infrastructure files.

