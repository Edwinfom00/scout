# Presence, memory transparency, and human intervention

Status: **Established for M0.10 documentation contracts**, except items marked **Proposed** or **Open**.

## 1. Avatar presence states

**Confirmed (M0.10 brief):** the avatar reflects the agent's activity in realtime.

Presence is a deterministic projection of committed state, owned by the Conversation module and delivered over the SSE `presence` topic. It is never optimistic, never inferred by a model, and never a source of truth.

| Presence state | Derived from | Meaning shown to user |
|---|---|---|
| `getting_to_know_you` | Agent `provisioned`, onboarding in progress | Setting up together |
| `activating` | Activation committed, sequence pending acknowledgement | Coming online |
| `deleting` | Agent `deleting` | Deleting your data |
| `suspended` | Agent `suspended` | On hold; reason shown |
| `paused` | Agent `paused`, or AI processing consent revoked | Paused by you; resume path shown |
| `needs_you` | Any open `waiting_user` intervention or `unknown` outcome awaiting confirmation | Waiting for your decision |
| `blocked` | Executions `blocked` by budget, resource, capability, or connection | Cannot continue; reason shown |
| `working` | At least one execution `running` | Working on a named mission |
| `waiting` | Executions only in `queued`, `waiting_provider`, or `retry_scheduled` | Waiting; next time shown when known |
| `responding` | Conversation turn in generation | Writing a reply |
| `idle` | Agent `ready`, none of the above | Ready |

Rules:

1. **Deterministic priority.** When several apply, the highest row in the table wins. The same committed inputs always yield the same state.
2. **Truthful.** `working` requires a committed `running` execution. Scout never animates activity that is not happening, and never shows success before a committed terminal outcome (ARC-036).
3. **Detail on demand.** The avatar shows one state; the activity panel lists every active mission and execution with its own state.
4. **Connection state is separate.** A lost SSE stream shows a client-side "reconnecting" indicator; it does not change agent presence.
5. **Accessible.** Every state has a text label and an accessible announcement for changes. Color and motion are never the only carriers. Reduced motion uses still poses.
6. **Persona-independent.** Avatar and accent color change appearance only; the state set and priority are identical for every persona.

```text
PresenceProjection {
  tenantId
  agentId
  state
  reasonCode?
  activeMissionReferences[]
  openInterventionCount
  projectionVersion
  computedAt
}
```

## 2. Memory transparency

Scout shows what it knows, where each item came from, and what it is used for (QR-009, BR-024). The memory view is a set of owner queries; it introduces no new storage.

| Section | Content | Controls |
|---|---|---|
| Verified facts | Profile facts with evidence and verification state | Correct, delete |
| Your preferences | Declared preferences with source (onboarding, settings, conversation) | Edit, delete |
| What Scout inferred | Inferences, clearly labeled, with confidence band and supporting signals | Confirm, reject, delete |
| Feedback and outcomes | Signals Scout learned from | Delete |
| Recently learned | New proposals from conversation and outcomes, awaiting confirmation | Confirm, reject |
| Used for | For any item: recent recommendations, drafts, or decisions that used it | Navigate |

Rules:

- Labels distinguish verified fact, user preference, explicit feedback, outcome, and inference (BR-020). Confidence never appears as verification.
- "Why" links on recommendations, drafts, and agent statements open the provenance of the memory items used.
- A correction or deletion shows its effect: dependent recommendations and drafts are invalidated and, where needed, recomputed (M0.3).
- Persona settings, consent, policy, and budget are shown in their own settings, not as memory, because memory never represents authority (M0.3 invariant 7).
- **Proposed:** Scout does not infer special-category personal data (for example health, religion, ethnicity, sexual orientation, political opinion). The exact list and any legal exceptions are **Open** and belong to policy section 11.
- Export includes memory with provenance in the machine-readable format (**Proposed** in M0.1).

## 3. Human intervention

Human intervention uses the M0.5 `waiting_user` contract and the M0.6 approval workflow. M0.10 defines how it is experienced.

| Surface | Behavior |
|---|---|
| Needs-you queue | Every open intervention with its reason, governing rule and version, safe options, expiry if any, and affected mission |
| Approval card | Exact target, recipient, channel, content, data disclosed, reversibility, policy clause; bound to proposal ID and payload hash; no preselected accept |
| Take over | The user edits a draft directly. Any edit invalidates prior approval and creates a new proposal |
| Stop and pause | Always visible; executes immediately without a model; synchronous denial of new grants before acknowledgement (M0.6) |
| Unknown outcome | Plain statement that Scout cannot confirm the result, what to check (for example the Sent folder), and an attestation control |
| Explanation | For any blocked or escalated action, the cited policy rule (M0.1 policy approval rules) |

Rules:

- An intervention response is an authenticated typed command. A material change to target, content, policy, consent, skill, capability, or evidence invalidates it (ARC-168).
- Presence shows `needs_you` while any intervention is open.
- Personality does not change intervention content, ordering, or urgency.
- Expiry, reminder cadence, and per-kind expiry behavior remain **Open** (M0.5). Missing configuration means no expiry: the intervention waits and never auto-resolves to approval.

## 4. Failure scenarios

| Scenario | Required behavior |
|---|---|
| Projection lags execution | Presence shows the last committed state; it never runs ahead |
| Two executions, one `running`, one `waiting_user` | `needs_you` wins; panel lists both |
| Memory view query fails for one owner | Show the sections available and label the missing one; never imply nothing is stored |
| User deletes a memory item used by an open draft | Draft proposal invalidated; approval required again on a recomputed draft |
| Intervention answered after its inputs changed | Response rejected; new proposal shown |
