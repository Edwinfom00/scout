# User journeys

Status: **Confirmed** for journey order and gates. Screen structure is **Proposed**.

## 1. Mandatory onboarding

1. The user creates an account and accepts the base privacy and service terms.
2. Scout imports or captures professional history and target goals.
3. The user uploads one or more CVs. Scout extracts facts, identifies gaps or conflicts, and requests corrections.
4. Scout produces a validated professional profile. Blocking inconsistencies must be resolved or explicitly marked unknown.
5. The user defines role, work-mode, compensation, and exclusion preferences.
6. The user defines geographic targets in MapLibre, including remote rules and included or excluded areas.
7. The user connects optional tools and approves scopes separately for reading and acting.
8. The user customizes communication templates and selects which may be used by each mode.
9. Scout generates the user-specific AI delegation policy from the completed context.
10. The user reviews the complete individualized policy, including action classes, escalation rules, and the five-hour weekly ceiling, then explicitly approves that policy version.
11. The user reviews and affirmatively accepts the current professionally reviewed AI Delegation Agreement version. This is separate from policy approval and all connector/action consents.
12. Scout validates every onboarding gate server-side and activates the operational workspace.

Exit state: validated profile, at least one valid CV, at least one target, geographic policy, approved delegation policy, accepted current agreement, selected initial mode, and recorded consents. Connected tools are optional unless required by the selected action. Until a draft agreement is professionally reviewed and approved, the operational agreement-acceptance gate remains unavailable and the workspace must not be activated.

## 2. Discovery

1. Scout queries authorized native sources and refreshes relevant entries from the shared opportunity index.
2. Fallback search is used only when native and indexed coverage is insufficient.
3. Results are normalized, deduplicated, freshness-checked, and matched privately against the user.
4. The user sees match reasons, concerns, source, freshness, geography, and recommended next action.
5. Save, dismiss, correction, and outcome signals update personal intelligence without taking external action.

## 3. Copilot action

1. The user selects an opportunity and an action such as tailoring a CV, drafting a message, or preparing an application.
2. Scout assembles verified facts, the opportunity record, the selected template, and policy constraints.
3. Scout creates a preview and highlights assumptions or missing information.
4. The user edits or approves the exact external action.
5. Scout executes once, records the result, and schedules only follow-up work the user approved.

## 4. Autopilot execution

1. A schedule, source update, or approved rule creates a durable task.
2. Scout rechecks mode, policy version, consent, connector health, opportunity freshness, duplication, weekly time, and internal cost limits.
3. It plans bounded steps using registered skills and checkpoints each material result.
4. It acts only within pre-approved action classes. Ambiguity, sensitive questions, policy conflicts, and exhausted limits pause the task for the user.
5. Completion, partial completion, or failure is visible with evidence, time used, cost class, and recovery options.

## 5. Incremental learning

1. The user corrects a fact, changes a preference, dismisses a match, edits a draft, or records an outcome.
2. Scout classifies the signal as verified fact, preference, feedback, or inferred pattern.
3. Verified facts require evidence or explicit user confirmation; inferred patterns remain distinguishable and reversible.
4. Future rankings and drafts use the updated intelligence, while existing consent and delegation limits remain unchanged.

## 6. Revoke or recover

1. The user pauses Autopilot, revokes a tool, narrows consent, or replaces the delegation policy.
2. New actions stop immediately; running tasks stop at the next safe checkpoint.
3. Scout reports any external action already completed and offers safe recovery or manual follow-up.
4. Resumption requires current consent, policy, connector health, and budget.

