# Policy enforcement, external actions, documents, and intelligence

Status: **Established for M0.8 documentation contracts**, except items marked **Proposed** or **Open**.

This document places every integration operation behind the [central policy decision](../trust-security/policy-and-approval.md#1-central-policy-decision) and the [idempotency contract](../messaging-and-execution.md#idempotency-contract). It adds integration-specific inputs; it creates no new authority path.

## 1. Policy enforcement points and permissions

### Additional policy inputs

| Input | Owner | Effect |
|---|---|---|
| `providerDataEligibility(providerKey, sensitivityClass)` | Provider Registry | Denies sending a data class (for example `tenant_private_cv`) to a provider whose data-processing review is not accepted for that class |
| `connectionState` and `ConnectionCapabilitySet` | Connections | Denies a capability whose scopes are not granted or whose connection is not `active` |
| `capabilityVerification` | Provider Registry | Denies capabilities without an accepted, unexpired verification record |
| `circuitState`, `rateBucket` | Provider Registry, Connections | Defers rather than denies; never converts to `allow` for a different binding unless the binding is an approved fallback |

### Enforcement points

| Operation | Checked at | Minimum gates |
|---|---|---|
| Start a connection | Connect command | Authenticated owner, onboarding state permits connector setup, requested scopes map to selected capabilities, consent screen version recorded |
| Create a provider subscription | Subscription command | Active connection, current read consent, a mission that needs it |
| Fetch private connected-account data | Each fetch, including webhook-triggered syncs | Read consent, mode, purpose, kill switch, rate bucket, budget |
| Send or publish externally | Immediately before the adapter call | One-use execution grant bound to connection, recipient, payload hash, versions, idempotency claim ([ARC-183](../acceptance-criteria.md)) |
| Upload a document | Upload authorization middleware | Tenant, onboarding state, file type and size policy, storage plan supports private access |
| Read a document | Each read | Tenant ownership; signed URL issued only after authorization and never stored |
| Run inference on tenant data | Before each request | Current AI processing consent covering the provider and data class (M0.10), provider data eligibility, Context Manifest, token reservation |
| Create a sandbox workspace | Not reachable | Capability disabled |

### Integration permission matrix

| Capability | Discovery | Copilot | Autopilot | Data class leaving Scout |
|---|---|---|---|---|
| `connection.connect` / `connection.revoke` | User command | User command | Never by the agent | Scopes only |
| `email.send` | Never | Exact approval of sender connection, recipients, subject, body, attachments | Approved action class, verified recipient, approved template ([policy](../trust-security/policy-and-approval.md#permission-matrix)) | Approved message only |
| `email.read_sync` | Disabled | Disabled | Disabled | n/a until restricted-scope blockers are resolved |
| `document.upload` / `document.read` | Owner only | Owner only | Read for an approved mission's minimum fields | File to storage provider only |
| `inference.private` | Allowed for private recommendation tasks when AI processing consent is current and provider data eligibility is accepted | Same | Same, within mission scope | Context Manifest content only |
| `inference.public` (GDE) | Not a tenant action | Not a tenant action | Not a tenant action | Public source evidence only |
| `workspace.create` (Daytona) | Disabled | Disabled | Disabled | n/a |
| Any LinkedIn capability | Disabled | Disabled | Disabled | n/a |

A user can grant `email.send` for one connection without granting it for another. Action-class consent names the connection.

## 2. Idempotent external actions

`email.send` is the reference external action.

```mermaid
sequenceDiagram
    participant X as Execution
    participant C as Control plane
    participant H as Action history
    participant A as Email adapter
    participant B as Broker / provider
    X->>C: request grant (connection, recipients, payloadHash, versions)
    C->>H: claim idempotency key (claimed)
    C-->>X: one-use grant
    X->>A: send(grant, payload)
    A->>A: verify grant, sender connection, payload hash
    A->>H: mark submitted (before network send)
    A->>B: send
    B-->>A: accepted | rejected | timeout
    A->>H: terminal outcome + receipt
```

Rules:

1. The idempotency key derives from tenant, occurrence, capability, sender connection, canonical recipients, payload hash, and action ordinal ([M0.5](../agent-runtime.md#cancellation-retries-and-external-idempotency)).
2. `submitted` is recorded before the network call. After that, a retry never resends without proof.
3. Neither Gmail `messages.send` nor Graph `sendMail` has a documented idempotency key, and Composio's support is unverified. Treat `idempotency = none`.
4. Reconciliation requires reading the mailbox, which the send-only scope does not allow. An ambiguous send therefore becomes `unknown`, is shown truthfully, and asks the user to confirm from their Sent folder. The user's answer is recorded as an attestation. "Not sent" allows a new attempt only with a new approval and ordinal.
5. Provider acceptance is recorded as `accepted_by_provider`, never `delivered`. Graph `sendMail` returns `202 Accepted`, which Microsoft states does not mean processing completed.
6. **Proposed:** set a deterministic RFC 5322 `Message-ID` derived from the idempotency key, so that reconciliation becomes possible if a read capability is ever approved.
7. Trigger.dev dispatch uses a global-scope idempotency key equal to Scout's logical work key; Scout's action history remains canonical.

Other side-effecting integration operations follow the same claim-submit-reconcile pattern: subscription create and stop (reconcilable by listing subscriptions), upload (reconcilable by content hash and file key), and connection revoke (reconcilable by connection status).

## 3. Private document storage

```mermaid
stateDiagram-v2
    [*] --> authorized: upload authorized, pending artifact created
    authorized --> received: verified completion callback
    authorized --> expired: no completion before expiry
    received --> quarantined: hash, size, type recorded
    quarantined --> available: validation and accepted scanning pass
    quarantined --> rejected: validation or scan fails
    available --> deleting: deletion command
    rejected --> deleting
    deleting --> deleted: provider deletion confirmed
```

- **Private plan required.** UploadThing private files are a paid-plan feature (verified 2026-12-07). Upload capability is disabled until a private access-control configuration is active and verified.
- **Pending record first.** Scout creates a tenant-bound pending artifact before issuing an upload. The completion callback must reference that pending record; an upload without one is an orphan and is deleted by reconciliation ([M0.2](../providers-and-deployment.md#deployment-failure-scenarios)).
- **Opaque keys.** File keys and custom IDs contain no tenant ID, name, or filename. Original filenames are stored only in Scout metadata.
- **Signed access only.** A short-lived signed URL is generated per authorized read. It is never stored, logged, placed in events, sent to a model, or cached. The lifetime is **Open configuration**.
- **Quarantine before use.** Extraction reads only `available` artifacts. Scanning provider and parser isolation remain **Open** ([M0.6](../trust-security/threat-model.md#threat-register)). Until accepted, the artifact is not marked scanned.
- **Region pinned.** The storage region is a configuration decision made before the first upload. **Open**.
- **Deletion.** A Scout tombstone blocks access immediately; provider deletion follows and is reconciled. Derived text and facts follow [deletion rules](../trust-security/data-lifecycle-and-incident-response.md#4-account-and-workspace-deletion).
- **Deduplication.** Content hash within one tenant only. There is no cross-tenant deduplication.

## 4. Persistent intelligence

| Integration-derived item | Stored as | Owner | Rule |
|---|---|---|---|
| Provider latency, error, and limit history | Platform operational metrics without tenant labels | Provider Registry | Drives circuits and routing; never in tenant memory |
| Connection lifecycle and scope changes | Connection records and audit facts | Connections, Audit | Intelligence may reference them; learning cannot change them ([BR-023](../../product/business-rules.md)) |
| External action outcomes (sent, unknown, rejected) | Episodic and outcome memory with action-receipt provenance | PAR Intelligence | Used for follow-up and learning proposals; never as proof of delivery |
| Email-derived opportunities (when read is enabled) | Private source evidence | PAR | Never enters GDE ([M0.4](../discovery/source-registry-and-adapters.md#public-and-private-source-separation)) |
| Model outputs | Untrusted proposals with model configuration ID and Context Manifest reference | Owning module | Validated before state change ([domain modules](../domain-modules.md#deterministic-decision-services)) |
| Tokens, raw provider payloads, webhook bodies, signed URLs | Not stored in memory | n/a | Never |

Revoking a connection does not delete learned memory automatically. It stops new derivation, and memory deletion follows the user's explicit command and the accepted retention policy ([M0.6](../trust-security/data-lifecycle-and-incident-response.md#3-memory-deletion-and-correction)).

## 5. Failure scenarios

| Scenario | Required behavior |
|---|---|
| Send times out after `submitted` | `unknown`; user confirms from Sent folder; no automatic resend |
| Provider rejects recipient address | `rejected`; terminal for this approval; draft remains editable |
| Consent revoked between grant and send | Grant invalidated; adapter rejects; nothing sent |
| Connection's sender address changed upstream | Sender verification fails; `requires_user`; approval invalidated |
| Upload completes but callback lost | Pending record expires; reconciliation finds the file by key and deletes or attaches it only if the callback is later verified |
| Signed URL leaked by the user | Short lifetime limits exposure; no URL is stored to revoke; incident path if abuse suspected |
| Tenant-private inference requested while provider data eligibility is unaccepted | Deny with `provider_data_not_eligible`; deterministic path or user-visible limitation |
| Free storage plan configured by mistake | Upload capability fails its private-access verification and stays disabled |
