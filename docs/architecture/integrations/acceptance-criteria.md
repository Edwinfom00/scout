# M0.8 integration acceptance criteria

Status: **Established as documentation acceptance criteria**. Passing them requires implementation evidence; this documentation-only milestone does not claim runtime compliance.

These criteria extend the [architecture acceptance criteria](../acceptance-criteria.md), product criteria AC-030, AC-052, and AC-053, the [M0.6 security criteria](../trust-security/acceptance-criteria.md), and the [M0.7 economics criteria](../economics/acceptance-criteria.md).

## Contracts and discovery

- **INT-001:** Domain, skill, and planning code references only Scout capability keys; dependency checks find no vendor SDK type, broker action slug, or provider endpoint outside adapters.
- **INT-002:** Every enabled binding has a provider descriptor, an `IntegrationCapability` with pinned vendor operation version, and an accepted, unexpired verification record.
- **INT-003:** A newly published broker action, a provider tool listing, or a model-proposed tool name produces no callable capability.
- **INT-004:** Connection introspection stores granted scopes; a capability whose required scopes are not all granted is not resolvable for that connection.
- **INT-005:** Schema drift in a provider response quarantines the capability and returns `unavailable` with `schema_drift`; no field is guessed.
- **INT-006:** Each adapter's request mapper sends only its declared `dataSent` fields; a fixture with extra domain fields proves they are dropped.

## OAuth, credentials, and connection health

- **INT-010:** OAuth state is single-use, tenant-bound, and expiring; replayed or expired callbacks are rejected and audited.
- **INT-011:** Callback query parameters (including broker-appended `user_id` and status) never determine tenant or connection; activation requires the broker account to belong to the tenant's `brokerUserRef`.
- **INT-012:** No token, broker key, OAuth client secret, signing secret, or signed URL appears in database rows, client payloads, model input, events, task payloads, SSE, logs, audit payloads, or memory.
- **INT-013:** An adapter call with a `credentialRef` owned by another `brokerUserRef` is refused, audited as a security event, and quarantines the connection.
- **INT-014:** Revocation denies new grants synchronously, stops subscriptions, and commits `revoked` even when upstream cleanup fails; cleanup is retried and shown as pending.
- **INT-015:** A refresh failure or 401 after refresh moves the connection to `reauthorization_required` and stops new effects without retrying the old credential.
- **INT-016:** Active health probes run only for connections used by active missions or on user request, and every probe is metered.
- **INT-017:** Provider-wide failure changes Provider Registry state, not each tenant's connection record.

## Webhooks and realtime

- **INT-020:** Each inbound provider endpoint verifies its signature over the raw body in constant time and enforces a timestamp window before parsing.
- **INT-021:** A 2xx is returned only after the inbox receipt and its outbox event commit; duplicates by provider event ID produce no second effect.
- **INT-022:** Inbox receipts contain no message bodies, subjects, or attachments.
- **INT-023:** Notification processing re-evaluates consent and kill switch, then syncs from the stored cursor; a notification for a revoked connection fetches nothing.
- **INT-024:** Subscription renewal uses Scout-owned `renewAfter` records and a fixed set of platform wake-ups; no per-user durable-execution schedule exists.
- **INT-025:** A lapsed subscription triggers catch-up from the last cursor and records the gap; a partial sync never infers deletion.
- **INT-026:** SSE connection and provider-status topics are tenant-filtered and contain no secrets, payload content, or grants; reconnect converges on the durable projection.

## Routing, cost, and resilience

- **INT-030:** Every metered provider call has a trace showing T0–T2 checks and the reason each was insufficient.
- **INT-031:** Route resolution is deterministic for the same configuration, health, budget, and clock; a model cannot select or reorder bindings.
- **INT-032:** Free-tier allowances are tracked as partitioned provider budget units; exhausting one yields `provider_budget_exhausted`, not uncapped overage.
- **INT-033:** Deferrable work scheduled for off-peak pricing still reserves at the peak price unless start and finish are guaranteed off-peak; user-started work is never delayed for price.
- **INT-034:** Rate buckets mirror each provider's documented unit; a 429 updates the bucket and honours `Retry-After` without opening the provider circuit.
- **INT-035:** Circuits count only provider-attributable faults; per-connection 401s and user 4xx do not open them.
- **INT-036:** No identity-bound action (email send) falls back to another connection, provider, or Scout-owned mail path.
- **INT-037:** Every private DeepSeek request carries a non-personal per-tenant `user_id` and GDE requests a fixed shared value; no request enables provider server-side search or fetch, and no request is routed through an unreviewed gateway or intermediary.

## Actions, documents, and intelligence

- **INT-040:** `email.send` records `submitted` before the network call; a timeout after that yields `unknown`, a user-facing confirmation request, and no automatic resend.
- **INT-041:** Provider acceptance is recorded as `accepted_by_provider`, never as delivered.
- **INT-042:** Copilot email approval binds sender connection, recipients, subject, body, attachments, and payload hash; any change invalidates it.
- **INT-043:** Upload is unavailable unless the storage configuration verifies private access; a public-access configuration fails the check.
- **INT-044:** Uploads without a matching pending artifact are deleted by reconciliation; extraction reads only `available` artifacts.
- **INT-045:** Signed artifact URLs are generated per authorized read and never stored, cached, logged, or sent to a model.
- **INT-046:** A tenant-private data class is never sent to a provider whose data eligibility for that class is not accepted.
- **INT-047:** Integration-derived memory records provenance to the action receipt or authorized fetch; learning never changes scopes, consent, or connection state.

## Provider-specific gates

- **INT-050:** No LinkedIn capability is resolvable, and no component fetches LinkedIn pages automatically.
- **INT-051:** No Gmail or Outlook read scope is requested until restricted-scope verification ownership and assessment are documented as complete for the OAuth client in use.
- **INT-052:** Daytona remains unresolvable until an accepted isolation decision specifies per-sandbox egress control.
- **INT-053:** Public OSM tile and Nominatim endpoints are not configured for production; place search is disabled when no accepted geocoder exists, while manual geometry remains available.
- **INT-054:** Durable-execution task payloads contain identifiers and versions only.

## M0.8 documentation completion

- **INT-060:** Architecture, decision, and domain-module maps link the integration documents and ADR 0011.
- **INT-061:** Every provider fact in the capability matrix cites a primary source and retrieval date, and verified facts are separated from unresolved limitations.
- **INT-062:** Proposed and Open integration choices are visibly unresolved and fail closed.
- **INT-063:** M0.8 adds no application code, dependency manifest, installed package, provider account, OAuth client, webhook registration, database object, job, deployment file, or infrastructure initialization.
