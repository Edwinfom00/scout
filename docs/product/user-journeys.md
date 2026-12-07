# User journeys

Status: **Confirmed** for journey order and gates. Screen structure is **Proposed**.

## 1. Mandatory onboarding

Stage order amended in M0.10; it supersedes the M0.1 order, which placed targets before geography. Detailed contracts are in the [onboarding journey](../architecture/agent-experience/onboarding-journey.md).

1. The user creates an account and acknowledges the base privacy notice.
2. **AI consent.** The user reviews which inference providers process which data, where, and why, and records a separate AI processing consent decision.
3. **Meet and personalize the agent.** The user names the agent and chooses its avatar, accent color, personality, and conversation language, or confirms the defaults. The agent introduces itself as an AI agent.
4. **Professional knowledge.** Scout captures professional history through manual entry, CV upload and extraction, or conversation. Scout identifies gaps or conflicts and requests corrections. Blocking inconsistencies must be resolved or explicitly marked unknown, producing a validated profile.
5. **Validated CV.** The user selects a validated uploaded CV, or reviews and approves a CV that Scout generates only from verified or confirmed profile facts.
6. **Geography.** The user defines geographic targets on an interactive MapLibre globe or the equivalent list path, including remote rules and included or excluded areas.
7. **Career objectives.** The user defines role, seniority, work-mode, compensation, and exclusion preferences.
8. **Tool connections.** The user connects optional tools and approves scopes separately for reading and acting.
9. **Autonomy boundaries.** The user selects an initial mode, customizes communication templates and their mode eligibility, decides each Autopilot action class, then reviews the complete generated delegation policy, including action classes, escalation rules, and the five-hour weekly ceiling, and explicitly approves that policy version.
10. **Agreement.** The user reviews and affirmatively accepts the current professionally reviewed AI Delegation Agreement version. This is separate from policy approval, AI processing consent, and all connector/action consents.
11. **Activation.** Scout validates every onboarding gate server-side, activates the agent and the operational workspace, and then plays the activation sequence.

Exit state: acknowledged notices, recorded AI processing consent, confirmed persona, validated profile, at least one valid CV, at least one target, geographic policy, approved delegation policy, accepted current agreement, selected initial mode, and recorded consents. Connected tools are optional unless required by the selected action. Until a draft agreement is professionally reviewed and approved, the operational agreement-acceptance gate remains unavailable and the workspace must not be activated.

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

## 7. Conversation and proactive assistance

1. The user returns and sees a since-you-were-away briefing built from committed activity, open interventions, and new recommendations.
2. The user asks the agent a question or gives an instruction in conversation, optionally anchored to an opportunity, mission, or draft.
3. Read requests are answered with provenance. State-changing requests appear as a proposal card that the user confirms with an explicit control; external actions follow the Copilot or Autopilot rules.
4. Scout proactively surfaces recommendations with reasons and evidence; the user acts, dismisses, or snoozes, and those signals update personal intelligence.
5. The avatar shows what the agent is doing from committed state; the needs-you queue lists every pending intervention; stop and pause are always one action away.
