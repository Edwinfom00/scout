# Webhooks, provider events, and realtime connection events

Status: **Established for M0.8 documentation contracts**, except items marked **Proposed** or **Open**. Replay windows, size limits, renewal margins, and debounce intervals are **Open configuration**.

Inbound provider messages are untrusted hints. They wake Scout up; they never carry authority, and their payloads are not facts until an authorized fetch and domain validation confirm them. This refines the [M0.2 webhook invariant](../providers-and-deployment.md#deployment-invariants) and the [inbox pattern](../messaging-and-execution.md#transactional-publication-and-consumption).

## 1. Inbound sources

| Source | Carries | Verification (verified 2026-12-07 unless noted) | Owning module |
|---|---|---|---|
| Composio trigger delivery | Gmail and Outlook trigger events for a connected account | `webhook-id`, `webhook-timestamp`, `webhook-signature` headers; HMAC-SHA256 over `{id}.{timestamp}.{rawBody}`; SDK default 300-second timestamp tolerance; secret rotatable; source IPs dynamic | Connections |
| Composio connection lifecycle | Connected account expired or failed | Same as above | Connections |
| UploadThing upload completion callback | File key, size, type, metadata set by Scout middleware | Provider signature per UploadThing server SDK (**to verify against current docs before enablement**) | CVs and Files |
| Gmail push (direct adapter only, **Proposed** alternative) | Email address and new `historyId` | Cloud Pub/Sub push; authentication mechanism to verify | Connections |
| Microsoft Graph change notifications (direct adapter only, **Proposed** alternative) | Subscription ID, change type, resource reference; lifecycle events | `validationToken` handshake on create; `clientState` echo (max 128 characters); lifecycle events `reauthorizationRequired`, `subscriptionRemoved`, `missed` | Connections |
| Trigger.dev, DeepSeek, MapLibre, Daytona | None required | Scout calls these providers; their results return on the call path | n/a |

LinkedIn has no inbound integration. No capability that would need one is enabled.

## 2. Ingestion pipeline

```mermaid
sequenceDiagram
    participant P as Provider or broker
    participant E as Webhook edge adapter
    participant O as Owning module
    participant DB as PostgreSQL
    participant W as Durable worker
    P->>E: POST raw body + headers
    E->>E: size limit, verify signature, timestamp window
    E->>O: recordReceipt(providerKey, eventId, minimal envelope)
    O->>DB: insert inbox receipt + outbox event (unique providerKey+eventId)
    E-->>P: 2xx only after commit
    W->>DB: claim inbox receipt
    W->>O: process: resolve connection, check consent, sync from cursor
    O->>DB: commit changes + events + new cursor
```

Rules:

1. **Verify before parse.** Use the raw body. Compare signatures in constant time. Reject an expired timestamp. A failure returns a non-2xx status, writes a security audit fact, and stores nothing else.
2. **Separate endpoints per provider and environment.** Preview, development, and production never share URLs or signing secrets ([deployment invariants](../providers-and-deployment.md#deployment-invariants)).
3. **Commit before acknowledging.** The receipt and its outbox event commit atomically before the 2xx. Providers retry on failure; duplicates are expected.
4. **Deduplicate by provider event ID.** Unique key `(providerKey, providerEventId)`. A provider without an event ID uses a hash of the verified body plus timestamp.
5. **Store minimally.** The receipt keeps IDs, event type, subscription or account reference, and a body hash. Email bodies, subjects, and attachments in a webhook payload are discarded. Content is fetched later through the authorized adapter.
6. **Never trust payload identity.** Tenant and connection are resolved by Connections from the subscription or connected-account reference it owns. Email addresses or user IDs in the payload are not used for lookup authority.
7. **Unknown subscription.** Acknowledge, record an orphan receipt without tenant scope, and schedule a best-effort unsubscribe. Never guess an owner.
8. **No synchronous work.** The edge adapter does no provider calls, model calls, or domain decisions.

## 3. Processing: notifications are cursors, not data

| Provider pattern | Processing rule |
|---|---|
| Gmail notification gives a new `historyId` | Sync from the connection's stored cursor with `history.list`; persist the new cursor in the same commit as accepted changes |
| Graph notification references a changed resource | Fetch the resource or run a delta sync under current consent; ignore payload content as authority |
| Composio trigger payload with normalized message data | Treat as a hint plus untrusted content; when content is required, re-read through the read capability under current consent |
| Cursor reported invalid or too old | Record a sync gap; run a bounded resynchronization window approved by configuration; never infer deletions from a partial sync |

Before fetching anything, the worker re-evaluates the connection state, read consent, mode, kill switch, budget, and rate bucket. If read consent was revoked after the notification arrived, the receipt is closed as `discarded_no_authority` and nothing is fetched.

Ordering: notifications can arrive late, duplicated, or out of order. Cursor-based sync makes order irrelevant. Bursts are coalesced per connection with a debounce window (**Open**), so many notifications cause one sync.

Email content obtained this way is PAR-private, untrusted, and subject to the [private email discovery rule](../discovery/source-registry-and-adapters.md#public-and-private-source-separation). It never enters GDE.

## 4. Subscription lifecycle

```text
ProviderSubscription {
  tenantId, connectionId, subscriptionId
  providerKey, resource, changeTypes[]
  verificationRef                 clientState hash or broker trigger ID; secret held in secret store
  createdAt, expiresAt, renewAfter
  cursor                          historyId, delta token, or broker cursor
  state: active | renewing | lapsed | stopping | stopped
}
```

| Provider fact (verified 2026-12-07) | Scout rule |
|---|---|
| Gmail `watch` must be renewed at least every 7 days; Google recommends daily | Renewal is a coalesced platform task that scans `renewAfter`, not one Trigger.dev schedule per user |
| Graph Outlook message subscriptions last under 7 days (10,080 minutes); with resource data, under 1 day (1,440 minutes) | Scout requests notifications without resource data, so it can use the longer lifetime and keep content off the notification path |
| Graph sends `reauthorizationRequired`, `subscriptionRemoved`, and `missed` lifecycle events | Map to connection health `reauthorization_required`, `subscription_lapsed`, and a catch-up sync respectively |
| Trigger.dev Free allows 10 schedules per project | Per-user schedules are not used; Scout owns renewal intent in its database and uses a small fixed set of platform wake-ups ([M0.5 scheduling](../agent-runtime.md#scheduling-prioritization-and-concurrency)) |

A subscription is created only for a connection with current read consent for a mission that needs it. Revocation, disconnect, mission retirement, or deletion stops it.

## 5. Realtime connection events

Committed connection, subscription, and provider-health changes are projected to the authenticated tenant over the existing SSE transport ([messaging and execution](../messaging-and-execution.md#realtime-communication)).

| SSE topic | Projects | Audience filter |
|---|---|---|
| `connections` | Connection state and health, scope changes, subscription lapse, cleanup pending | Owning tenant only; account address masked |
| `provider-status` | Provider-wide `degraded` or `unavailable` for providers the tenant uses | Non-sensitive; no other tenant's data; derived from Provider Registry |
| `executions` (existing) | `waiting_provider`, `retry_scheduled` with next eligible time, `requires_user` for reauthorization | Owning tenant only |
| `presence` (M0.10) | Agent presence state and reason | Owning tenant only |
| `notifications` (M0.10) | Notification created, updated, resolved | Owning tenant only; no sensitive content beyond the inbox projection |

Realtime messages never carry tokens, webhook payloads, email content, or grants. A disconnect never affects processing; reconnect replays by cursor or reloads the durable projection.

## 6. Failure scenarios

| Scenario | Required behavior |
|---|---|
| Invalid signature or stale timestamp | Reject with non-2xx; audit; no receipt; alert on a sustained rate |
| Valid delivery replayed after the tolerance | Rejected by timestamp; within tolerance, deduplicated by event ID |
| Database unavailable at delivery | Return non-2xx so the provider retries; never acknowledge an uncommitted receipt |
| Notification flood from one mailbox | Debounce per connection; per-connection rate bucket; one sync per window |
| Notification for a revoked connection | Close receipt as `discarded_no_authority`; ensure subscription stop is scheduled |
| Signing secret rotated | Accept old and new secrets only during a configured overlap window; then old is rejected |
| Subscription silently expired | `renewAfter` scan detects it; mark `lapsed`, resubscribe, catch up from cursor, record gap |
| Payload contains instructions addressed to the agent | Treated as data; never reaches policy, tools, or prompts as instructions ([prompt-injection controls](../trust-security/threat-model.md#indirect-prompt-injection-and-untrusted-external-content)) |
| Webhook content conflicts with a later fetch | The authorized fetch wins; the webhook payload is never stored as fact |
