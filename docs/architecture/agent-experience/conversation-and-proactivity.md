# Conversation, continuity, proactivity, and notifications

Status: **Established for M0.10 documentation contracts**, except items marked **Proposed** or **Open**.

## 1. Conversation is an interface, not an authority

Conversation is one way to reach the same application use cases as the rest of the interface. It owns no decision that another module owns.

```mermaid
flowchart LR
    M[User message] --> C[Conversation module]
    C --> IC[Intent proposal from model]
    IC --> V[Deterministic validation against closed intent registry]
    V -->|read intent| Q[Owner queries with provenance]
    V -->|state-changing intent| CARD[Typed command proposal card]
    CARD -->|explicit user control| CMD[Owner command via HTTPS]
    V -->|out of scope| D[Decline and redirect]
    Q --> R[Response rendered in persona style]
```

Rules:

1. **Messages are untrusted input.** A user message is data. Model interpretation of it is a proposal validated against the closed intent registry and its schemas.
2. **Reads answer with provenance.** Statements about the user, an opportunity, or Scout's activity come from owner queries and cite their source and verification state. Unknown stays unknown.
3. **Writes need an explicit control.** A state-changing intent becomes a typed command proposal shown as a card with the exact change. The user confirms with an interface control bound to the proposal ID and content hash. Free text such as "yes, send it" can open or focus the card but never satisfies it.
4. **External actions follow the M0.6 approval workflow.** In-chat approval uses the same bound approval control as anywhere else; the chat surface adds no shortcut.
5. **No elevation by conversation.** Conversation cannot raise mode, broaden consent, approve policy, or raise a limit. These requests open the owning settings flow, which requires its own affirmative approval.
6. **Narrowing is easy.** A persistent stop and pause control outside the chat executes immediately without a model. A narrowing intent detected in chat (pause, stop, revoke, disconnect) produces a one-tap confirmation card.
7. **No hidden reasoning.** Scout shows decisions, reason codes, and evidence, not model chain-of-thought (M0.3, M0.5).

## 2. Conversation contract

The Conversation module (new, PAR) owns agent sessions (M0.5 left their owner unassigned), conversation turns, context anchors, command proposals created from conversation, and the presence projection ([presence](presence-transparency-and-intervention.md)).

```text
ConversationTurn {
  tenantId
  agentId
  agentSessionId
  turnId
  role: user | agent
  contentReference
  contextAnchors[]: { kind: opportunity | mission | execution | draft | intervention | memory, id }
  intentKey?
  intentRegistryVersion?
  contextManifestId?
  commandProposalId?
  personaVersion
  createdAt
}
```

- `contextAnchors` record what the user is looking at. Anchor IDs from the client are untrusted; the server re-authorizes each before use.
- Every agent turn that used inference references its Context Manifest.
- Turn content is private tenant data with retention **Open** (M0.5 open item).

## 3. Contextual continuity

Continuity comes from durable state, not transcript replay. A chat transcript is not memory (M0.3).

On each turn, the Context Compiler assembles, in priority order within the token budget:

1. policy, safety, and required-disclosure blocks;
2. anchored objects and open interventions;
3. canonical memory relevant to the intent, with provenance;
4. a bounded summary of recent activity from committed execution and notification projections;
5. the most recent turns of the current session, truncated first;
6. the persona style block, lowest priority.

On return after absence, Scout shows a **since you were away** briefing built from committed activity: completed, partial, failed, blocked, and `unknown` outcomes; open interventions; new recommendations; budget state; and connection health. It is generated from projections and reason codes, so it is accurate even if no model is available.

Conversation-derived learning follows BR-020 to BR-024. An explicit statement ("I don't want agency roles") becomes a preference proposal that Scout shows for confirmation ("Remember this?"). Inferred patterns stay inferences and are listed in memory transparency. Nothing learned in conversation can change consent, policy, scope, mode, or budget (BR-023).

## 4. Cost

- Interactive conversation is user-initiated work governed by the `interactive_inference_envelope` entitlement (**Open** value). It does not consume autonomous seconds (BR-050).
- Work that a conversation starts in the background, such as a requested search mission, is autonomous work and is reserved and charged as such.
- Reuse precedes inference: deterministic intents (status, quota, "what do you know about X") are answered from projections without a model where possible.
- Under degradation, conversation remains available for control, status, and own-data intents even if inference-backed intents are reduced.

## 5. Proactive recommendations

**Confirmed (M0.10 brief):** Scout is proactive. Proactivity is delivered through the existing mission model, never through unprompted external action.

| Source | Mechanism |
|---|---|
| New or changed opportunity matching a target | `event_driven` mission on `OpportunityCanonicalized.v1` / `OpportunityStateChanged.v1` |
| Periodic review of pipeline and targets | `permanent` mission |
| Stale profile, expiring CV, policy review due, reconnect needed | Deterministic rules over owner state |
| Follow-up due on an approved action | Previously approved follow-up mission |

```text
Recommendation {
  tenantId
  recommendationId
  kind: opportunity | next_action | profile_gap | policy_review | connection_health
  subjectReference
  reasonCodes[]
  evidenceReferences[]
  freshnessState
  proposedAction?: { capabilityKey, requiresApproval: true }
  dedupeKey
  expiresAt?
  state: new | seen | acted | dismissed | snoozed | expired
}
```

Matching owns `Recommendation` records and their state. Notifications owns the inbox entry that presents one and references it by ID.

Rules:

- A recommendation is an in-app item. Acting on it goes through the normal mode and approval path.
- Every recommendation shows why (reason codes and evidence), freshness, and concerns (QR-008).
- `dedupeKey` prevents repeats. A dismissed recommendation does not return unless its evidence materially changes.
- Dismiss, snooze, and act are explicit feedback signals for learning.
- No manipulative urgency: no invented deadlines, scarcity, or social pressure. A deadline is shown only when the source states one.
- Frequency caps, quiet hours, and digest windows are **Open** configuration; missing values disable proactive delivery beyond the in-app list rather than defaulting to unlimited.
- Proactive generation is background autonomous work and is budgeted. It is an optional feature that degrades first (M0.7 `conserve` and above); control and safety notices never degrade.

## 6. Notifications

The Notifications module (new, PAR) owns notification records, inbox state, per-class preferences, and channel delivery. A notification is a projection of a committed fact; it never carries authority.

| Class | Examples | User can mute | Status |
|---|---|---|---|
| `control` | Revocation, kill switch, security event, budget or resource stop, deletion progress, agent paused or suspended | No | Established |
| `intervention` | `waiting_user`, approval needed, `unknown` outcome to confirm | No while pending; delivery channel configurable | Established |
| `outcome` | Execution completed, partially completed, failed, cancelled | Yes | Established |
| `recommendation` | Proactive recommendations | Yes | Established |
| `connection` | Reauthorization required, subscription lapsed | No while it blocks a mission | Established |
| `learning` | New preference proposal to confirm | Yes | Established |

```text
Notification {
  tenantId
  notificationId
  class
  sourceEventId
  subjectReference
  titleKey
  bodyParameters
  dedupeKey
  createdAt
  readAt?
  resolvedAt?
}
```

Channels:

| Channel | Status |
|---|---|
| In-app inbox and SSE `notifications` topic | Established |
| Browser push | **Open**: provider, permission UX, and payload policy not selected |
| Email to the user's own address from Scout | **Open**: needs a platform transactional mail provider; this is not the user's connected mailbox and not a fallback for it (M0.8) |
| Mobile push | Out of scope; no mobile application is in the MVP |

Rules for any out-of-app channel, once accepted (**Proposed**):

- Carry no sensitive content: class, a neutral title, and a link. No CV, recipient, message body, or match details.
- Never contain a one-click approve action. Approval requires an authenticated session and the bound approval control.
- Respect quiet hours except for `control`.

Deduplication: one notification per `dedupeKey`; repeated events update the existing item. Resolution of the underlying fact (intervention answered, connection restored) resolves the notification.

**Blocker:** without an accepted out-of-app channel, a user who is away does not learn of a pending intervention until they return. Interventions stay pending and never auto-approve; intervention expiry behavior remains **Open** (M0.5).

## 7. Failure scenarios

| Scenario | Required behavior |
|---|---|
| Model proposes an intent not in the registry | Reject; answer with a decline and redirect |
| Model claims an action was taken | Rejected unless an owner projection confirms it; Scout reports only committed outcomes |
| User types approval text for a pending send | Focus the bound approval card; do not approve |
| Chat request to switch to Autopilot | Open the mode and policy flow; no change from chat |
| Anchor references another tenant's object | Non-enumerating denial; audit |
| SSE disconnect | Inbox and briefing reload from durable state; nothing is lost |
| Duplicate opportunity events | One recommendation per `dedupeKey` |
| Budget exhausted | Proactive generation pauses with a visible reason; control notifications continue |
| Inference unavailable | Deterministic intents, inbox, briefing, stop and pause keep working; inference-backed intents labeled unavailable |
