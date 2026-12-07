# Connections, OAuth lifecycle, credentials, and health

Status: **Established for M0.8 documentation contracts**, except items marked **Proposed** or **Open**. Grant TTLs, probe intervals, and renewal margins are **Open configuration**; missing values disable the dependent capability.

The PAR Connections module owns every tenant connection. Consent owns what a connection may be used for ([M0.6](../trust-security/policy-and-approval.md#3-distinct-authorization-records)). A connection proves technical access; it never grants authority.

## 1. Connection model

```text
Connection {
  tenantId, connectionId, version
  providerKey                     e.g. composio
  upstreamService                 e.g. gmail, outlook, linkedin
  oauthClientMode                 broker_managed | scout_owned_client
  brokerUserRef                   opaque pseudonym, never an email or tenant ID
  credentialRef                   opaque broker or vault handle; not a token
  accountKind                     consumer | workspace | organization | unknown
  accountIdentifierHash           hash of the upstream account address for recipient/sender checks
  requestedScopes[], grantedScopes[]
  capabilitySetVersion            see adapter contracts
  state                           see lifecycle
  health                          see section 5
  subscriptions[]                 push/webhook registrations owned by this connection
  createdAt, lastVerifiedAt, revokedAt?
}
```

- `brokerUserRef` is a keyed hash of the tenant ID with a per-environment secret. The broker never receives a tenant ID, name, or email from Scout.
- The upstream account address is stored only as needed for sender verification and display, under tenant-private ownership.
- One tenant may hold several connections of one service. A skill step names the connection explicitly; Scout never picks "any" connected mailbox.

## 2. OAuth lifecycle

```mermaid
stateDiagram-v2
    [*] --> requested: user starts connect
    requested --> authorizing: state + PKCE issued
    authorizing --> active: callback verified, scopes introspected
    authorizing --> abandoned: expiry or user cancel
    active --> reauthorization_required: invalid_grant, 401 after refresh, provider lifecycle signal
    active --> scope_drift: granted scopes differ from record
    scope_drift --> active: user re-consents, mapping reconciled
    reauthorization_required --> authorizing: user reconnects
    active --> revoking: user, operator, or deletion
    reauthorization_required --> revoking
    scope_drift --> revoking
    revoking --> revoked: Scout-side revocation committed
    revoked --> [*]
    abandoned --> [*]
```

| Step | Required behavior |
|---|---|
| Request | Authenticated owner command. Records requested scopes, purpose, and the consent screen version shown. Requests only scopes for capabilities the user selected. |
| Authorize | Single-use `state` bound to tenant, connection, and expiry; PKCE where the flow supports it. Broker-hosted flows use the broker's connect link with Scout's callback; Scout still verifies the returning state. |
| Callback | Validate state, expiry, tenant session, and that the returned broker account belongs to `brokerUserRef`. Redirect payload fields are never trusted as identity ([M0.6 threat register](../trust-security/threat-model.md#threat-register)). |
| Introspect | Read granted scopes and account kind from the provider or broker. Store what was granted, not what was requested. Derive the `ConnectionCapabilitySet`. |
| Activate | Commit `active` plus outbox event. Consent records for action classes remain separate and are not created by connecting. |
| Refresh | Owned by the token holder (broker or vault). Scout observes outcomes only. A refresh failure moves to `reauthorization_required`. |
| Reauthorize | New `authorizing` cycle. Prior grants stay invalid; reconnecting never revives revoked consent. |
| Revoke | See section 4. |

**Scope minimization:** Gmail and Outlook scopes are requested per capability, not per service. A send-only connection does not request read scopes. Adding a capability later is an incremental authorization with its own consent record ([QR-007](../../product/requirements.md)).

**OAuth client ownership (Open):** whether production connections use the broker's managed OAuth clients or Scout-owned clients configured in the broker is an open decision. It affects whose name is on the consent screen, who carries Google verification and assessment, which quota pool applies, and portability if the broker changes. See [the capability matrix](provider-capability-matrix.md#composio). Until accepted, connected-tool capabilities remain disabled for production.

## 3. Credential isolation

| Secret | Holder | Scout stores | Never appears in |
|---|---|---|---|
| End-user OAuth access and refresh tokens | Broker vault, or an accepted provider-backed secret store for a direct adapter (**Open**) | `credentialRef` only | Database rows, client, model input, events, Trigger.dev payloads, SSE, logs, audit payloads |
| Broker API key (acts for every connected account) | Platform secret store, per environment | Nothing | Same as above; only the connected-tool adapter's server and worker role can read it |
| OAuth client secrets (Scout-owned clients) | Broker configuration or platform secret store | Nothing | Same as above |
| Webhook signing secrets | Platform secret store, per provider and environment | Key ID only | Same as above |
| Inference, upload, and durable-execution API keys | Platform secret store, per environment | Nothing | Same as above |

Confused-deputy control: the broker API key can act for any connected account, so every adapter call must pass the `credentialRef` loaded from the tenant's own connection record under trusted tenant context, and the adapter verifies that the broker reports that account as owned by the same `brokerUserRef` before the call. A mismatch is a security event, the call is refused, and the connection is quarantined.

Rotation: platform secrets rotate per the accepted secret-management policy (**Open**). Rotation of a broker API key must not require users to reconnect; this property is a verification item for the chosen broker.

## 4. Revocation and disconnect

1. The user command synchronously denies new grants for the connection through Consent and Connections before acknowledging ([M0.6 revocation](../trust-security/policy-and-approval.md#6-revocation-and-emergency-stop)).
2. Mark `revoking`; invalidate unconsumed grants; queued work reloads authority and refuses to start.
3. Stop provider subscriptions owned by the connection (for example a Gmail `watch` stop or a Microsoft Graph subscription delete).
4. Ask the broker or provider to revoke or delete the upstream credential.
5. Commit `revoked` even if step 3 or 4 fails. Retry cleanup as a bounded reconciliation task and show "revoked in Scout; provider cleanup pending" until confirmed.
6. Purge cached private payloads derived only from this connection per the accepted retention policy. Canonical memory derived from it follows [memory deletion](../trust-security/data-lifecycle-and-incident-response.md#3-memory-deletion-and-correction) rules, not automatic deletion.

Provider-originated revocation (token revoked upstream, password reset, admin policy) is detected through refresh failure, a 401 after refresh, or a lifecycle notification. It moves to `reauthorization_required`, stops new effects, and notifies the user. Scout does not retry with the same credential.

## 5. Connection health monitoring

```text
ConnectionHealth {
  state: healthy | degraded | rate_limited | reauthorization_required
       | scope_drift | subscription_lapsed | provider_unavailable | revoked
  reasonCode, since, lastSuccessfulCallAt, lastProbeAt
  nextRetryAt?, subscriptionExpiresAt?
  version
}
```

Health has three input classes. None of them grants authority.

| Input | Source | Cost discipline |
|---|---|---|
| Passive | Every `AdapterOutcome` for the connection | Free; primary signal |
| Lifecycle | Provider or broker events: reauthorization required, subscription removed, missed notifications, account expired | Free; processed through the webhook inbox |
| Active probe | Cheapest read-only call that the granted scopes allow | Metered and budgeted; only for connections used by an active mission or on explicit user request; coalesced; never runs for idle connections |

Rules:

- Provider-wide failures (circuit open, provider budget exhausted) are Provider Registry state, not connection state. The UI shows them as `provider_unavailable` without changing each tenant's record.
- Subscription expiry is tracked per connection. Renewal runs ahead of expiry by a configured margin (**Open**). A missed renewal moves to `subscription_lapsed` and triggers a catch-up sync from the stored cursor, not a blind resubscribe.
- `rate_limited` carries `nextRetryAt` from the provider. Work waits as `retry_scheduled`; it is not reported as a failure.
- Health transitions are committed, versioned, audited, and emitted as events. They also mark the delegation policy for review when [BR-045](../../product/business-rules.md) applies.

## 6. Connection events and realtime

| Event | Emitted when |
|---|---|
| `connection.requested.v1` | Connect started |
| `connection.activated.v1` | Callback verified and scopes introspected |
| `connection.scopes_changed.v1` | Granted scopes differ from the record |
| `connection.health_changed.v1` | Any health state transition |
| `connection.subscription_renewed.v1` / `connection.subscription_lapsed.v1` | Push registration lifecycle |
| `connection.revoked.v1` | Scout-side revocation committed |
| `connection.provider_cleanup_completed.v1` | Upstream revocation confirmed |

All events use the [tenant-scoped envelope](../messaging-and-execution.md#event-envelope) and carry IDs, states, reason codes, and scope names only. The `connection health` SSE topic projects these committed events with a cursor; it never carries tokens, account addresses beyond the tenant's own masked display, or authority ([M0.5 streaming](../agent-runtime.md#streaming-activity-and-durable-projection)).

## 7. Failure scenarios

| Scenario | Required behavior |
|---|---|
| OAuth callback replayed or state expired | Reject, audit, keep connection `authorizing` until expiry, then `abandoned` |
| Callback returns an account owned by another broker user | Reject as a security event; no connection is activated |
| User grants fewer scopes than requested | Activate with the granted set; requested-but-missing capabilities remain unavailable and visible |
| Refresh token revoked upstream mid-mission | `reauthorization_required`; running steps stop at the next safe checkpoint; nothing is retried with the old credential |
| Broker unavailable | Provider circuit opens; connections show `provider_unavailable`; no alternate route to the same mailbox exists, so work waits or pauses |
| Broker reports a scope Scout never requested | `scope_drift`; quarantine capabilities until reviewed |
| Revoke call to broker fails | Scout-side revocation stands; cleanup retried and shown as pending |
| Webhook subscription expires unnoticed | Lapse detection triggers catch-up sync from the last cursor; gap is recorded |
| Broker API key leaked | Kill switch for the provider; rotate; audit adapter calls by `brokerUserRef`; incident workflow |
