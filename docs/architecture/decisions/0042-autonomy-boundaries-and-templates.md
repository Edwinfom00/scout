# 0042: Autonomy boundaries and communication templates

Status: **Accepted**
Date: 2026-12-11

## Context

On 2026-12-11 the user asked to continue the unfinished ninth onboarding screen, autonomy boundaries, and to finish it in the visual language of the preceding stages. The [onboarding journey](../agent-experience/onboarding-journey.md#7-stage-8-autonomy-boundaries) requires an initial mode, reviewed communication templates, separate Autopilot action-class decisions, and a generated delegation policy approved in full. The existing work covered most of the server and domain implementation but not the complete screen, localization, migrations, or documentation.

The policy artifact and approval are not present. This slice therefore cannot complete stage 8, unlock the agreement, or grant operational authority.

## Decision

| Concern | Choice |
|---|---|
| Modules | Add `src/modules/delegation/` for mode and action-class boundary records and `src/modules/templates/` for user communication-template versions. Neither module imports persona or another product module; Onboarding composes their public commands and queries |
| Mode | Closed catalog `discovery`, `copilot`, `autopilot`, catalog version `1`. Selecting the current mode is idempotent. Moving below Autopilot appends a withheld decision for every current grant before recording the lower mode, so a partial failure narrows authority |
| Action classes | Catalog version `1` exposes `email.send` separately for Gmail and Outlook. A grant is accepted only in Autopilot, only when the corresponding connection is currently `connected` with `act` access, and only with a daily limit of 1, 3, 5, or 10. A grant pins the exact connected-record ID, so disconnecting and reconnecting requires a fresh action decision. Withholding is valid in every mode. Application submission and calendar scheduling are displayed as unavailable and cannot be granted |
| Action disclosure | Every decision pins disclosure version `1` and a SHA-256 hash of the action, connection, and five fixed rules: approved templates, verified recipients, daily limit, stop on unknowns, and immediate revocability for new work |
| Templates | Closed catalog version `1`: recruiter outreach, application cover note, application follow-up, and interview thank-you. Each version has a server-owned purpose, English or French content, subject and body, eligible modes (`copilot`, `autopilot`, either, or neither), normalized content hash, and only the documented variables |
| Records | Migration `0021` adds append-only `delegation_mode_selection`, `action_class_decision`, and `communication_template_version`; `0022` refuses `UPDATE` on all three tables; `0023` binds granted action decisions to the exact connection record. New versions or decisions are appended; rows are deleted with the user |
| Gate | Every write authenticates the session and proves that stage 8 is unlocked from owner-committed onboarding state. Connection eligibility is recomputed on the server. Delegation and template store failures deny the write with stable errors |
| Stage state | `not_started` when neither module has a record, `in_progress` after any record, and `boundaries_set` after the mode and required action decisions are set and all four templates are reviewed. All three map to an incomplete onboarding stage because the delegation policy is not built or approved |
| Screen | Reuse the established onboarding frame, stage header, persona accent, `rounded-md` borders, flat surfaces, responsive grids, visible keyboard focus, and English/French localization. The screen has a mode comparison, per-account action decisions, and four editable templates with resolved-variable previews and mode eligibility. Its final status explicitly says policy review is still pending |
| Persona boundary | The agent name and accent appear only in presentation. No persona field is stored by Delegation or Templates or supplied to their decisions. External templates use the user's name and professional facts, never the agent name |
| Events | Best-effort sanitized structured logs announce committed mode, action-class, and template-version records without template content, user text, or secrets. Durable outbox publication waits for the M1 remainder |

The `email.send` catalog and its limits are provisional onboarding inputs only. This slice adds no connected-tool action, execution grant, central policy decision, budget, or runtime use. It does not accept DEC-060, DEC-080, or any other Open or Proposed register entry.

## Consequences

- A lost or narrowed connection makes an earlier grant ineffective without deleting its history. Restoring a connection does not bypass the mode, disclosure, template, policy, agreement, readiness, budget, or execution checks that remain to be built.
- User scope is the Better Auth user ID because tenant membership and the persistent agent belong to the unimplemented M1 remainder. Tenant migration and cross-tenant integration tests remain required before operational use.
- The stage remains the current onboarding stage after boundaries are set. The next authorized slice must generate, render, export, review, and approve the full delegation policy before the agreement can unlock.
- Retention is unresolved (DEC-033). Account deletion cascades these rows, matching the currently implemented personal records, but no general retention schedule is established.
- The exact always-confirm catalog remains Open (DEC-080). The fixed stop rules are the already established non-delegable baseline, not an exhaustive always-confirm decision.

## Alternatives considered

- **Mark stage 8 complete after boundaries and templates.** Rejected: FR-016, AC-005, and the onboarding journey require full policy review and approval.
- **Treat a connected tool as permission to act.** Rejected: connector authorization and action-class consent are distinct records.
- **Preselect an Autopilot grant or infer one from the selected mode.** Rejected: every eligible action requires an explicit decision, and withholding every class is valid.
- **Store mutable current rows.** Rejected: history, attribution, revocation, and future policy regeneration need immutable versions.
- **Put the agent persona into template or permission decisions.** Rejected by ADR 0012 and the established persona invariants.

## Verification

Delegation tests cover mode selection, idempotency, required Autopilot decisions, fail-safe lowering, connection eligibility, exact limits, ineffective grants after connection loss, fresh decisions after reconnection, and store failure. Template tests cover both languages, all starter templates, normalization, variables, fixed purposes, immutable version numbers, hashing, mode eligibility, completion, and store failure. Boundary tests cover module imports, server-only files, absence of persona, and authenticated stage gates. Onboarding progress tests prove that `boundaries_set` remains incomplete and cannot unlock the agreement. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` are the completion checks. Migrations `0021` to `0023` are generated and not applied.
